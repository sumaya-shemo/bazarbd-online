USE bazarbd;

INSERT INTO categories (name) VALUES
  ('Fashion'), ('Electronics'), ('Home & Kitchen'), ('Grocery'), ('Beauty');

INSERT INTO products (category_id, name, description, price, stock) VALUES
  (1, 'Cotton Panjabi',          'Embroidered cotton panjabi, Eid collection',        1850.00, 120),
  (1, 'Jamdani Saree',           'Handwoven Jamdani saree from Narayanganj',          6500.00,  40),
  (1, 'Kolhapuri Sandals',       'Leather sandals, all sizes',                        1250.00,  80),
  (1, 'Girls Salwar Kameez',     'Festive 3-piece set',                               2400.00,  60),
  (2, 'Smartphone 6.5" 128GB',   'Dual SIM, 5000mAh battery',                        21990.00,  25),
  (2, 'Bluetooth Earbuds',       'Noise isolation, 20h battery',                      1590.00, 150),
  (2, 'Power Bank 10000mAh',     'Fast charging, dual USB',                           1350.00, 100),
  (2, '32" LED TV',              'HD ready, HDMI x2',                                17500.00,  15),
  (3, 'Rice Cooker 1.8L',        'Non-stick inner pot, keep-warm',                    3200.00,  45),
  (3, 'Electric Kettle 1.7L',    'Auto shut-off, stainless steel',                    1450.00,  70),
  (3, 'Non-stick Cookware Set',  '5-piece set with lids',                             4200.00,  30),
  (4, 'Miniket Rice 25kg',       'Premium polished rice',                             1850.00, 200),
  (4, 'Mustard Oil 5L',          'Cold-pressed mustard oil',                          1150.00, 180),
  (4, 'Premium Dates 1kg',       'Ajwa dates, imported',                              1600.00, 140),
  (4, 'Vermicelli & Sugar Combo','Eid shemai combo pack',                              450.00, 300),
  (5, 'Attar Perfume 12ml',      'Alcohol-free traditional attar',                     950.00,  90),
  (5, 'Henna Cone Pack (6)',     'Natural mehendi cones',                              280.00, 250),
  (5, 'Face Wash 100ml',         'Daily gentle cleanser',                              360.00, 160);

INSERT INTO customers (name, email, phone, city) VALUES
  ('Rakib Hasan',    'rakib@example.com',   '01711000001', 'Dhaka'),
  ('Nusrat Jahan',   'nusrat@example.com',  '01811000002', 'Chattogram'),
  ('Tanvir Ahmed',   'tanvir@example.com',  '01911000003', 'Sylhet'),
  ('Farhana Akter',  'farhana@example.com', '01611000004', 'Rajshahi'),
  ('Imran Hossain',  'imran@example.com',   '01511000005', 'Khulna');

INSERT INTO orders (customer_id, total, status) VALUES
  (1,  3700.00, 'DELIVERED'),
  (2,  6500.00, 'SHIPPED'),
  (3, 22940.00, 'PAID'),
  (4,  1900.00, 'PLACED');

INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES
  (1, 1, 2, 1850.00),
  (2, 2, 1, 6500.00),
  (3, 5, 1, 21990.00),
  (3, 16, 1, 950.00),
  (4, 15, 2, 450.00),
  (4, 17, 1, 280.00),
  (4, 18, 2, 360.00);
