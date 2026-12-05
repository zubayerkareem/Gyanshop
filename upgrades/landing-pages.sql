-- Run once on an existing database (phpMyAdmin > Import) to add landing pages.
CREATE TABLE IF NOT EXISTS landing_pages (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    slug          VARCHAR(100)  NOT NULL UNIQUE,
    title         VARCHAR(200)  NOT NULL,
    status        ENUM('draft','published') NOT NULL DEFAULT 'draft',
    template_key  VARCHAR(50)   NOT NULL DEFAULT '',
    sections      LONGTEXT      NOT NULL,
    products      TEXT          NOT NULL,
    settings      TEXT          NOT NULL,
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE orders ADD COLUMN landing_page_id INT NULL, ADD INDEX idx_orders_landing (landing_page_id);
