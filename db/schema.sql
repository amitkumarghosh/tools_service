-- MySQL 8.0+. Safe to re-run: existing tables are left untouched.
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS users (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  username        VARCHAR(100) NOT NULL,
  password_hash   VARCHAR(255) NOT NULL,
  password_algo   ENUM('sha256','bcrypt') NOT NULL DEFAULT 'bcrypt',
  token_version   INT UNSIGNED NOT NULL DEFAULT 0,
  full_name       VARCHAR(150) NOT NULL,
  role            ENUM('Admin','Service_user') NOT NULL,
  email           VARCHAR(254) NULL,
  phone           VARCHAR(30)  NULL,
  active          TINYINT(1) NOT NULL DEFAULT 1,
  created_at      DATETIME(6) NULL,
  UNIQUE KEY uq_users_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS calls (
  id                   INT AUTO_INCREMENT PRIMARY KEY,
  unique_id            VARCHAR(50) NOT NULL,
  `timestamp`          DATETIME NOT NULL,
  customer_mobile      VARCHAR(30) NOT NULL,
  shop_name            VARCHAR(191) NOT NULL,
  customer_address     VARCHAR(500) NULL,
  machine              VARCHAR(191) NULL,
  warranty_status      VARCHAR(191) NULL,
  commitment_given     VARCHAR(191) NULL,
  call_received_by     VARCHAR(150) NULL,
  created_by_username  VARCHAR(100) NULL,
  job_status           ENUM('UNASSIGNED','PENDING','CLOSED') NOT NULL DEFAULT 'UNASSIGNED',
  allocated_to_username VARCHAR(100) NULL,
  allocation_date      DATETIME NULL,
  UNIQUE KEY uq_calls_unique_id (unique_id),
  KEY ix_calls_status (job_status, id),
  KEY ix_calls_alloc (allocated_to_username, job_status),
  CONSTRAINT fk_calls_creator FOREIGN KEY (created_by_username)
    REFERENCES users(username) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_calls_assignee FOREIGN KEY (allocated_to_username)
    REFERENCES users(username) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS service_status (
  id                        INT AUTO_INCREMENT PRIMARY KEY,
  unique_id                 VARCHAR(50) NOT NULL,
  `timestamp`               DATETIME NOT NULL,
  visit_status              VARCHAR(191) NULL,
  service_charges           DECIMAL(12,2) NOT NULL DEFAULT 0,
  spare_charges             DECIMAL(12,2) NOT NULL DEFAULT 0,
  additional_spare_charges  DECIMAL(12,2) NOT NULL DEFAULT 0,
  call_status               VARCHAR(191) NULL,
  reason_pending            TEXT NULL,
  pending_amount            DECIMAL(12,2) NOT NULL DEFAULT 0,
  remarks                   TEXT NULL,
  submitted_by_username     VARCHAR(100) NULL,
  KEY ix_ss_call (unique_id, id),
  UNIQUE KEY uq_ss_id_call (id, unique_id),
  CONSTRAINT fk_ss_call FOREIGN KEY (unique_id)
    REFERENCES calls(unique_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_ss_user FOREIGN KEY (submitted_by_username)
    REFERENCES users(username) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS service_documents (
  id                   INT AUTO_INCREMENT PRIMARY KEY,
  unique_id            VARCHAR(50) NOT NULL,
  service_status_id    INT NULL,
  status_timestamp     DATETIME NOT NULL,
  uploaded_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  filename             VARCHAR(255) NOT NULL,
  content_type         VARCHAR(255) NULL,
  file_size            BIGINT UNSIGNED NOT NULL,
  file_url             TEXT NOT NULL,
  uploaded_by_username VARCHAR(100) NULL,
  KEY idx_service_documents_status_id (service_status_id),
  KEY idx_service_documents_uploaded_by (uploaded_by_username),
  KEY idx_service_documents_call_uploaded (unique_id, uploaded_at),
  CONSTRAINT fk_doc_call FOREIGN KEY (unique_id)
    REFERENCES calls(unique_id) ON DELETE RESTRICT,
  CONSTRAINT fk_doc_status FOREIGN KEY (service_status_id, unique_id)
    REFERENCES service_status(id, unique_id) ON DELETE RESTRICT,
  CONSTRAINT fk_doc_user FOREIGN KEY (uploaded_by_username)
    REFERENCES users(username) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS dropdown_options (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  category   ENUM('shop_name','machine','warranty_status','commitment_given','visit_status','call_status') NOT NULL,
  name       VARCHAR(191) NOT NULL,
  active     TINYINT(1) NOT NULL DEFAULT 1,
  is_closing TINYINT(1) NOT NULL DEFAULT 0,
  UNIQUE KEY uq_option (category, name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- New: race-free daily counter for COM-DD-MM-YYYY-NN
CREATE TABLE IF NOT EXISTS call_sequences (
  seq_date DATE PRIMARY KEY,
  last_seq INT UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
