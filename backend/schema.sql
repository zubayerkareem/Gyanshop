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
    image_url           VARCHAR(500),
    gallery_images       TEXT,
    video_url           VARCHAR(500),
    stock               INT             NOT NULL DEFAULT 0,
    category_id         INT,
    cross_sell_ids      VARCHAR(50),
    review_type         VARCHAR(10)     NOT NULL DEFAULT 'text',
    review_images       TEXT,
    options             TEXT,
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
    created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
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
    ('footer_copyright',      ''),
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
    ('delivery_charge_amount',  '80'),
    ('free_delivery_threshold', '1800'),
    ('sales_popup_enabled',          '0'),
    ('sales_popup_template',         '{customer} সম্প্রতি {product} কিনেছেন'),
    ('sales_popup_interval_seconds', '10'),
    ('sales_popup_display_seconds',  '6'),
    ('sales_popup_lookback_hours',   '720');

CREATE TABLE IF NOT EXISTS admins (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          ENUM('admin','moderator') NOT NULL DEFAULT 'admin',
    created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Default admin: username=admin, password=Admin1234!
-- CHANGE THIS PASSWORD IMMEDIATELY after first login.
-- Generate a new hash: php -r "echo password_hash('YourNewPassword', PASSWORD_DEFAULT);"
INSERT IGNORE INTO admins (username, password_hash, role) VALUES
    ('admin', '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin');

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
