CREATE DATABASE IF NOT EXISTS market_lane;
USE market_lane;

CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(50) PRIMARY KEY,
  label VARCHAR(100) NOT NULL,
  description VARCHAR(255) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  category_id VARCHAR(50) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  rating DECIMAL(2, 1) NOT NULL,
  stock INT NOT NULL,
  image VARCHAR(500) NOT NULL,
  badge VARCHAR(80) NOT NULL,
  description TEXT NOT NULL,
  CONSTRAINT fk_products_category
    FOREIGN KEY (category_id)
    REFERENCES categories(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
);

INSERT INTO categories (id, label, description, sort_order) VALUES
  ('electronics', 'Electronics', 'Smart gear and daily tech', 1),
  ('fashion', 'Fashion', 'Wearable essentials', 2),
  ('home', 'Home', 'Objects for calmer rooms', 3),
  ('beauty', 'Beauty', 'Care and grooming picks', 4),
  ('sports', 'Sports', 'Training and outdoor gear', 5)
ON DUPLICATE KEY UPDATE
  label = VALUES(label),
  description = VALUES(description),
  sort_order = VALUES(sort_order);

INSERT INTO products
  (id, name, category_id, price, rating, stock, image, badge, description)
VALUES
  (1, 'Aurora Wireless Headphones', 'electronics', 129.00, 4.8, 34, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80', 'Best seller', 'Noise-friendly listening with plush cushions, long battery life, and a compact fold.'),
  (2, 'Everyday Canvas Tote', 'fashion', 38.00, 4.6, 72, 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=80', 'New', 'A structured cotton tote with room for daily essentials, laptop, and market finds.'),
  (3, 'Ceramic Pour-Over Set', 'home', 54.00, 4.7, 9, 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80', 'Popular', 'A clean countertop brewer with a ribbed dripper and heat-safe glass server.'),
  (4, 'Botanical Skin Serum', 'beauty', 46.00, 4.9, 26, 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=900&q=80', 'Top rated', 'A lightweight daily serum with a smooth finish for morning and evening routines.'),
  (5, 'TrailFlex Running Shoes', 'sports', 112.00, 4.5, 18, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80', 'Fast ship', 'Responsive soles, breathable mesh, and steady grip for road runs or gym days.'),
  (6, 'Smart Desk Lamp', 'electronics', 79.00, 4.4, 41, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80', 'Save 15%', 'Adjustable white light, touch controls, and a slim profile for focused work.'),
  (7, 'Linen Weekend Shirt', 'fashion', 64.00, 4.6, 53, 'https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=900&q=80', 'New colors', 'Soft washed linen with an easy cut that works tucked, layered, or open.'),
  (8, 'Textured Cotton Throw', 'home', 72.00, 4.8, 23, 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=900&q=80', 'Cozy pick', 'A breathable woven throw for sofas, reading chairs, and cooler evenings.'),
  (9, 'Matte Hydration Bottle', 'sports', 32.00, 4.3, 67, 'https://images.unsplash.com/photo-1523362628745-0c100150b504?auto=format&fit=crop&w=900&q=80', 'Daily use', 'Double-wall insulation with a leak-resistant lid for commutes and workouts.')
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  category_id = VALUES(category_id),
  price = VALUES(price),
  rating = VALUES(rating),
  stock = VALUES(stock),
  image = VALUES(image),
  badge = VALUES(badge),
  description = VALUES(description);
