-- ============================================================
-- FreshCart Fruit Shop — MySQL RDS Schema
-- Database: PROJECT
-- ============================================================

CREATE DATABASE IF NOT EXISTS PROJECT
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE PROJECT;

-- ------------------------------------------------------------
-- Table: users
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    username        VARCHAR(50)  NOT NULL UNIQUE,
    email           VARCHAR(100) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(100) DEFAULT NULL,
    phone           VARCHAR(20)  DEFAULT NULL,
    is_active       TINYINT(1)   NOT NULL DEFAULT 1,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                                  ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: login_sessions
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS login_sessions (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    user_id         INT NOT NULL,
    session_token   VARCHAR(255) NOT NULL UNIQUE,
    ip_address      VARCHAR(45)  DEFAULT NULL,
    user_agent      VARCHAR(255) DEFAULT NULL,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at      TIMESTAMP    NOT NULL,
    CONSTRAINT fk_sessions_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: login_audit
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS login_audit (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    username_tried  VARCHAR(50)  NOT NULL,
    user_id         INT DEFAULT NULL,
    success         TINYINT(1)   NOT NULL,
    ip_address      VARCHAR(45)  DEFAULT NULL,
    attempted_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: products
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    description     VARCHAR(255) DEFAULT NULL,
    category        VARCHAR(50)  DEFAULT 'fruit',
    price           DECIMAL(10,2) NOT NULL,
    unit            VARCHAR(20)  NOT NULL DEFAULT 'kg',
    image_url       VARCHAR(255) DEFAULT NULL,
    stock_quantity  INT NOT NULL DEFAULT 0,
    is_active       TINYINT(1)   NOT NULL DEFAULT 1,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: orders
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
    id                INT AUTO_INCREMENT PRIMARY KEY,
    user_id           INT NOT NULL,
    order_status      ENUM('pending','confirmed','shipped','delivered','cancelled')
                        NOT NULL DEFAULT 'pending',
    total_amount      DECIMAL(10,2) NOT NULL,
    shipping_address  VARCHAR(255) NOT NULL,
    contact_phone     VARCHAR(20)  DEFAULT NULL,
    payment_method    ENUM('cod','card','upi') NOT NULL DEFAULT 'cod',
    created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                                    ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_orders_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: order_items
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS order_items (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    order_id        INT NOT NULL,
    product_id      INT NOT NULL,
    product_name    VARCHAR(100) NOT NULL,
    unit_price      DECIMAL(10,2) NOT NULL,
    quantity        INT NOT NULL,
    subtotal        DECIMAL(10,2) NOT NULL,
    CONSTRAINT fk_items_order
        FOREIGN KEY (order_id) REFERENCES orders(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_items_product
        FOREIGN KEY (product_id) REFERENCES products(id)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================
-- SAMPLE DATA
-- ============================================================

INSERT INTO products (name, description, category, price, unit, image_url, stock_quantity) VALUES
  ('Alphonso Mango',   'Sweet, fragrant, the king of mangoes',       'fruit', 180.00, 'kg', 'mango.jpg',      50),
  ('Fuji Apple',       'Crisp and juicy red apples',                 'fruit', 160.00, 'kg', 'apple.jpg',      80),
  ('Robusta Banana',   'Naturally ripened, energy-rich',             'fruit', 50.00,  'dozen', 'banana.jpg',  100),
  ('Kashmiri Cherry',  'Deep red, hand-picked cherries',             'fruit', 450.00, 'kg', 'cherry.jpg',     20),
  ('Nagpur Orange',    'Tangy-sweet, vitamin C rich',                'fruit', 90.00,  'kg', 'orange.jpg',     60),
  ('Thailand Papaya',  'Soft, sweet, ripens fast',                   'fruit', 45.00,  'piece', 'papaya.jpg',  40),
  ('Black Grapes',     'Seedless, sweet black grapes',               'fruit', 120.00, 'kg', 'grapes.jpg',     70),
  ('Golden Pineapple', 'Tropical, tangy-sweet',                      'fruit', 70.00,  'piece', 'pineapple.jpg', 30);

INSERT INTO users (username, email, password_hash, full_name, phone) VALUES
  ('jdoe', 'jdoe@example.com', '$2b$10$abcdefghijklmnopqrstuv1234567890abcdefghijklmnop', 'John Doe', '9876543210');

INSERT INTO orders (user_id, order_status, total_amount, shipping_address, contact_phone, payment_method)
VALUES (1, 'confirmed', 410.00, '12 MG Road, Chennai, TN 600001', '9876543210', 'cod');

INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, subtotal) VALUES
  (1, 1, 'Alphonso Mango', 180.00, 1, 180.00),
  (1, 2, 'Fuji Apple',     160.00, 1, 160.00),
  (1, 3, 'Robusta Banana', 50.00,  1, 50.00);

-- ============================================================
-- REQUIRED APPLICATION QUERIES (examples for backend, not to run directly)
-- ============================================================

-- Register a new user
-- INSERT INTO users (username, email, password_hash, full_name, phone) VALUES (?, ?, ?, ?, ?);

-- Look up a user by username
-- SELECT id, username, password_hash, is_active FROM users WHERE username = ? LIMIT 1;

-- Record a login attempt
-- INSERT INTO login_audit (username_tried, user_id, success, ip_address) VALUES (?, ?, ?, ?);

-- Create a session
-- INSERT INTO login_sessions (user_id, session_token, ip_address, user_agent, expires_at) VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 1 DAY));

-- Validate a session
-- SELECT s.id, s.user_id, u.username, u.full_name FROM login_sessions s JOIN users u ON u.id = s.user_id WHERE s.session_token = ? AND s.expires_at > NOW();

-- List active products
-- SELECT id, name, description, category, price, unit, image_url, stock_quantity FROM products WHERE is_active = 1 ORDER BY category, name;

-- Place an order (header)
-- INSERT INTO orders (user_id, order_status, total_amount, shipping_address, contact_phone, payment_method) VALUES (?, 'pending', ?, ?, ?, ?);

-- Place an order (items)
-- INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, subtotal) VALUES (?, ?, ?, ?, ?, ?);

-- Decrement stock
-- UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ? AND stock_quantity >= ?;

-- Fetch order history
-- SELECT id, order_status, total_amount, shipping_address, payment_method, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC;

-- Fetch line items
-- SELECT product_name, unit_price, quantity, subtotal FROM order_items WHERE order_id = ?;

-- Log out
-- DELETE FROM login_sessions WHERE session_token = ?;

-- Failed login attempts
-- SELECT COUNT(*) AS failed_attempts FROM login_audit WHERE username_tried = ? AND success = 0 AND attempted_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE);

-- Purge expired sessions
-- DELETE FROM login_sessions WHERE expires_at < NOW();

