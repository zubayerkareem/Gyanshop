-- ============================================================
-- Ecommerce Schema
-- Import via cPanel > phpMyAdmin > Import, or:
--   mysql -u USER -p DBNAME < schema.sql
-- ============================================================

CREATE TABLE IF NOT EXISTS categories (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100)    NOT NULL,
    image_url   VARCHAR(500),
    sort_order  INT             DEFAULT 0,
    created_at  TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS products (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    name                VARCHAR(255)    NOT NULL,
    description         TEXT,
    short_description   TEXT,
    long_description    TEXT,
    usp                 TEXT,
    price               DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    cost_price          DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    delivery_charges    TEXT            NULL,
    free_delivery       TINYINT(1)      NOT NULL DEFAULT 0,
    image_url           VARCHAR(500),
    gallery_images       TEXT,
    video_url           VARCHAR(500),
    stock               INT             NOT NULL DEFAULT 0,
    category_id         INT,
    cross_sell_ids      VARCHAR(50),
    review_type         VARCHAR(10)     NOT NULL DEFAULT 'text',
    review_images       TEXT,
    options             TEXT,
    default_variant_id  INT             NULL,
    faqs                TEXT,
    created_at          TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Variants: up to 3 option values per row (option1/2/3), each with its own
-- price/stock/SKU/image. `products.options` stores the option NAMES + full
-- value lists (JSON) so the storefront/admin know what option1/2/3 mean.
CREATE TABLE IF NOT EXISTS product_variants (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    product_id  INT             NOT NULL,
    option1     VARCHAR(100),
    option2     VARCHAR(100),
    option3     VARCHAR(100),
    sku         VARCHAR(100),
    price       DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    cost_price  DECIMAL(10,2)   NULL,
    stock       INT             NOT NULL DEFAULT 0,
    image_url   VARCHAR(500),
    created_at  TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS orders (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    customer_name   VARCHAR(255)    NOT NULL,
    customer_phone  VARCHAR(50)     NOT NULL,
    customer_email  VARCHAR(255),
    address         TEXT            NOT NULL,
    total           DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    subtotal        DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    delivery_charge DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    delivery_zone   VARCHAR(100)    NULL,
    fbp             VARCHAR(255)    NULL,
    fbc             VARCHAR(255)    NULL,
    event_source_url VARCHAR(500)   NULL,
    discount_amount DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    coupon_code     VARCHAR(50)     NULL,
    status          VARCHAR(50)     NOT NULL DEFAULT 'pending',
    event_id        VARCHAR(100)    UNIQUE,
    ip_address      VARCHAR(45),
    user_agent      VARCHAR(500),
    device_id       VARCHAR(100),
    courier_consignment_id INT         NULL,
    courier_tracking_code  VARCHAR(50) NULL,
    courier_status          VARCHAR(50) NULL,
    courier_sent_at         TIMESTAMP   NULL,
    refund_amount   DECIMAL(10,2)   NULL,
    refund_reason   VARCHAR(500)    NULL,
    refunded_at     TIMESTAMP       NULL,
    landing_page_id INT             NULL,
    created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_orders_landing (landing_page_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_orders_fraud_lookup ON orders (customer_phone, ip_address, device_id, created_at);

CREATE TABLE IF NOT EXISTS coupons (
    id                INT AUTO_INCREMENT PRIMARY KEY,
    code              VARCHAR(50)     NOT NULL UNIQUE,
    discount_type     ENUM('percent','fixed') NOT NULL DEFAULT 'fixed',
    discount_value    DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    min_order_amount  DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    max_uses          INT             NULL,
    used_count        INT             NOT NULL DEFAULT 0,
    active            TINYINT(1)      NOT NULL DEFAULT 1,
    expires_at        DATETIME        NULL,
    created_at        TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS order_items (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    order_id        INT             NOT NULL,
    product_id      INT             NOT NULL,
    product_name    VARCHAR(255)    NOT NULL,
    variant_id      INT             NULL,
    variant_label   VARCHAR(255)    NULL,
    quantity        INT             NOT NULL DEFAULT 1,
    price           DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS settings (
    setting_key     VARCHAR(100)    PRIMARY KEY,
    setting_value   TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed Meta CAPI + footer settings (edit via admin panel)
INSERT IGNORE INTO settings (setting_key, setting_value) VALUES
    ('site_name',             'আমার শপ'),
    ('site_logo_url',         ''),
    ('seo_description',       ''),
    ('og_image',              ''),
    ('meta_pixel_id',         ''),
    ('meta_access_token',     ''),
    ('meta_test_event_code',  ''),
    ('meta_capi_enabled',     '0'),
    ('footer_shop_name',      ''),
    ('footer_tagline',        ''),
    ('footer_address',        ''),
    ('footer_phone',          ''),
    ('footer_email',          ''),
    ('footer_facebook',       ''),
    ('footer_twitter',        ''),
    ('footer_instagram',      ''),
    ('footer_links_info',     ''),
    ('footer_links_support',  ''),
    ('footer_links_policy',   ''),
    ('fraud_check_enabled',   '0'),
    ('fraud_block_by_ip',     '0'),
    ('fraud_block_by_device', '1'),
    ('fraud_block_by_phone',  '1'),
    ('fraud_logic',           'OR'),
    ('fraud_window_hours',    '24'),
    ('steadfast_api_key',     ''),
    ('steadfast_secret_key',  ''),
    ('delivery_zones', '[{"id":"inside_dhaka","label":"ঢাকার ভিতরে","charge":60},{"id":"outside_dhaka","label":"ঢাকার বাইরে","charge":120}]'),
    ('sales_popup_enabled',          '0'),
    ('sales_popup_template',         '{customer} সম্প্রতি {product} কিনেছেন'),
    ('sales_popup_interval_seconds', '10'),
    ('sales_popup_display_seconds',  '6'),
    ('sales_popup_lookback_hours',   '720'),
    ('ticker_enabled', '1'),
    ('ticker_items', '["১৮০০ টাকা অর্ডারে ডেলিভারি চার্জ ফ্রি!","মাত্র ২৫০০ টাকা অর্ডারে ২৫০ গ্রাম হাতে তৈরি লাল চিনি এবং ডেলিভারি চার্জ ফ্রি!","মাত্র ৩৫০০ টাকা অর্ডারে ৫০০ গ্রাম হাতে তৈরি লাল চিনি এবং ডেলিভারি চার্জ ফ্রি!"]'),
    ('whatsapp_number', ''),
    ('low_stock_threshold', '10');

CREATE TABLE IF NOT EXISTS admins (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          ENUM('superadmin','admin','moderator') NOT NULL DEFAULT 'admin',
    active        TINYINT(1)   NOT NULL DEFAULT 1,
    created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- No default admin is seeded. The installer creates one; for a manual install run:
--   INSERT INTO admins (username, password_hash, role) VALUES ('you', '<bcrypt hash>', 'superadmin');
--   (hash: php -r "echo password_hash('YourPassword', PASSWORD_DEFAULT);")

CREATE TABLE IF NOT EXISTS login_attempts (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(100) NOT NULL,
    attempted_at  DATETIME     NOT NULL,
    INDEX idx_login_attempts_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS audit_log (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    admin_id    INT             NULL,
    username    VARCHAR(100)    NOT NULL,
    action      VARCHAR(100)    NOT NULL,
    entity_type VARCHAR(50)     NOT NULL,
    entity_id   INT             NULL,
    details     TEXT            NULL,
    ip_address  VARCHAR(45)     NULL,
    created_at  TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX idx_audit_entity ON audit_log (entity_type, entity_id);

CREATE TABLE IF NOT EXISTS order_status_history (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    order_id    INT             NOT NULL,
    from_status VARCHAR(50)     NULL,
    to_status   VARCHAR(50)     NOT NULL,
    changed_by  VARCHAR(100)    NOT NULL,
    admin_id    INT             NULL,
    created_at  TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS order_notes (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    order_id    INT             NOT NULL,
    admin_id    INT             NULL,
    username    VARCHAR(100)    NOT NULL,
    note        TEXT            NOT NULL,
    created_at  TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sessions (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    token       VARCHAR(128)    NOT NULL UNIQUE,
    admin_id    INT             NOT NULL,
    expires_at  DATETIME        NOT NULL,
    created_at  TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pages (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    slug        VARCHAR(100)    NOT NULL UNIQUE,
    title       VARCHAR(200)    NOT NULL,
    content     TEXT,
    updated_at  TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS blog_posts (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    title        VARCHAR(255)    NOT NULL,
    slug         VARCHAR(255)    NOT NULL UNIQUE,
    excerpt      TEXT,
    content      LONGTEXT,
    cover_image  VARCHAR(500),
    category     VARCHAR(100)    DEFAULT '',
    read_time    VARCHAR(50)     DEFAULT '',
    published    TINYINT(1)      NOT NULL DEFAULT 0,
    created_at   TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sliders (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    image_url   VARCHAR(500)    NOT NULL,
    video_url   VARCHAR(500),
    target_url  VARCHAR(500),
    type        VARCHAR(10)     NOT NULL DEFAULT 'hero',
    sort_order  INT             NOT NULL DEFAULT 0,
    active      TINYINT(1)      NOT NULL DEFAULT 1,
    created_at  TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Server-side Meta Conversions API outbox: one row per event, event_id UNIQUE
-- guarantees an event is never queued (and so never sent) twice.
CREATE TABLE IF NOT EXISTS capi_outbox (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    event_id    VARCHAR(64)   NOT NULL,
    event_name  VARCHAR(50)   NOT NULL,
    event_time  INT           NOT NULL,
    payload     MEDIUMTEXT    NOT NULL,
    status      ENUM('pending','sent','failed') NOT NULL DEFAULT 'pending',
    attempts    TINYINT       NOT NULL DEFAULT 0,
    last_error  VARCHAR(600)  NULL,
    created_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    sent_at     TIMESTAMP     NULL,
    UNIQUE KEY uq_capi_event_id (event_id),
    INDEX idx_capi_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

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
