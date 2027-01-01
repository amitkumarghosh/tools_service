ALTER TABLE users
  ADD COLUMN password_algo ENUM('sha256','bcrypt') NOT NULL DEFAULT 'bcrypt',
  ADD COLUMN token_version INT UNSIGNED NOT NULL DEFAULT 0;
