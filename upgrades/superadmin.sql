-- Run once on an existing database, BEFORE uploading the new PHP files.
ALTER TABLE admins
    MODIFY role ENUM('superadmin','admin','moderator') NOT NULL DEFAULT 'admin',
    ADD COLUMN active TINYINT(1) NOT NULL DEFAULT 1;

-- The oldest admin account becomes the superadmin.
UPDATE admins SET role = 'superadmin' WHERE role = 'admin' ORDER BY id LIMIT 1;
