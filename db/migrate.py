#!/usr/bin/env python3
"""One-time copy: SQLite -> cloud MySQL, with document files going to S3.
Env: SQLITE_PATH, MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE,
     MYSQL_SSL_CA (CA file path), S3_BUCKET, AWS_REGION, plus AWS credentials.
Needs: pip install pymysql cryptography boto3"""
import hashlib, os, re, sqlite3, sys, uuid
from datetime import datetime
from decimal import Decimal
from urllib.parse import quote
import boto3
import pymysql

TABLES = ["users", "calls", "service_status", "service_documents", "dropdown_options"]  # FK-safe order
DATES = {"created_at", "timestamp", "allocation_date", "uploaded_at", "status_timestamp"}
MONEY = {"service_charges", "spare_charges", "additional_spare_charges", "pending_amount"}


def convert(col, v):
    if v is None:
        return None
    if col in DATES:
        return datetime.fromisoformat(v) if v else None
    if col in MONEY:
        return Decimal(str(v)).quantize(Decimal("0.01"))
    return v


def s3_key(unique_id, filename):
    safe = re.sub(r"[^A-Za-z0-9._-]+", "_", filename)[-100:]
    return f"documents/{unique_id}/{uuid.uuid4()}-{safe}"


def main():
    bucket, region = os.environ["S3_BUCKET"], os.environ["AWS_REGION"]
    s3 = boto3.client("s3", region_name=region, endpoint_url=os.getenv("S3_ENDPOINT_URL"))
    ca = os.getenv("MYSQL_SSL_CA")
    uploaded, checksums = [], {}
    src = sqlite3.connect(f"file:{os.environ['SQLITE_PATH']}?mode=ro", uri=True)
    src.row_factory = sqlite3.Row
    if src.execute("PRAGMA foreign_key_check").fetchall():
        sys.exit("Source has broken foreign keys; fix them first.")
    db = pymysql.connect(
        host=os.getenv("MYSQL_HOST", "127.0.0.1"),
        port=int(os.getenv("MYSQL_PORT", "3306")),
        user=os.environ["MYSQL_USER"],
        password=os.environ["MYSQL_PASSWORD"],
        database=os.environ["MYSQL_DATABASE"],
        charset="utf8mb4",
        autocommit=False,
        ssl={"ca": ca} if ca else None,
    )
    try:
        with db.cursor() as cur:
            cur.execute("SET SESSION sql_mode='STRICT_ALL_TABLES,NO_ZERO_DATE'")
            for t in TABLES + ["call_sequences"]:
                cur.execute(f"SELECT COUNT(*) FROM `{t}`")
                if cur.fetchone()[0]:
                    sys.exit(f"Target table {t} is not empty; aborting.")
            # preflight: every column we will write must exist, before anything is uploaded
            missing = []
            for t in TABLES:
                need = {r[1] for r in src.execute(f"PRAGMA table_info({t})")}
                if t == "users":
                    need.add("password_algo")
                    need.add("token_version")
                if t == "service_documents":
                    need = (need - {"file_data"}) | {"file_url"}
                cur.execute(
                    "SELECT column_name FROM information_schema.columns "
                    "WHERE table_schema=DATABASE() AND table_name=%s",
                    (t,),
                )
                have = {r[0] for r in cur.fetchall()}
                missing += [f"{t}.{c}" for c in sorted(need - have)]
            if missing:
                sys.exit("Target is missing columns: " + ", ".join(missing))
            expected = {}
            for t in TABLES:
                rows = []
                for r in src.execute(f"SELECT * FROM {t} ORDER BY id"):
                    d = {k: convert(k, r[k]) for k in r.keys()}
                    if t == "users":
                        d["password_algo"] = "sha256"  # upgraded to bcrypt at next login
                        d["token_version"] = 0
                    if t == "service_documents":
                        data = d.pop("file_data")
                        key = s3_key(d["unique_id"], d["filename"])
                        s3.put_object(
                            Bucket=bucket,
                            Key=key,
                            Body=data,
                            ContentType=d["content_type"] or "application/octet-stream",
                        )
                        uploaded.append(key)
                        checksums[key] = hashlib.sha256(data).hexdigest()
                        d["file_url"] = f"https://{bucket}.s3.{region}.amazonaws.com/{quote(key)}"
                    rows.append(d)
                expected[t] = rows
                if rows:
                    cols = list(rows[0])
                    sql = (
                        f"INSERT INTO `{t}` ("
                        + ",".join(f"`{c}`" for c in cols)
                        + ") VALUES ("
                        + ",".join(["%s"] * len(cols))
                        + ")"
                    )
                    for d in rows:
                        cur.execute(sql, [d[c] for c in cols])
            seqs = {}
            for d in expected["calls"]:
                m = re.fullmatch(r"COM-(\d{2}-\d{2}-\d{4})-(\d+)", d["unique_id"])
                if m:
                    day = datetime.strptime(m[1], "%d-%m-%Y").date()
                    seqs[day] = max(seqs.get(day, 0), int(m[2]))
            for day, n in seqs.items():
                cur.execute("INSERT INTO call_sequences VALUES (%s,%s)", (day, n))
            # verify every value, and every S3 object, before committing
            for t, rows in expected.items():
                cur.execute(f"SELECT COUNT(*) FROM `{t}`")
                assert cur.fetchone()[0] == len(rows), f"{t}: row count mismatch"
                for d in rows:
                    cols = list(d)
                    cur.execute(
                        "SELECT " + ",".join(f"`{c}`" for c in cols) + f" FROM `{t}` WHERE id=%s",
                        (d["id"],),
                    )
                    for c, got in zip(cols, cur.fetchone()):
                        want = d[c]
                        assert got == want, f"{t} id={d['id']} column {c} differs"
                print(f"{t}: {len(rows)} rows verified")
            for key, digest in checksums.items():
                body = s3.get_object(Bucket=bucket, Key=key)["Body"].read()
                assert hashlib.sha256(body).hexdigest() == digest, f"S3 object {key} differs"
            print(f"S3: {len(checksums)} files verified")
        db.commit()
        print("Committed.")
    except BaseException:
        db.rollback()
        for key in uploaded:  # do not leave orphan files behind
            s3.delete_object(Bucket=bucket, Key=key)
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()
