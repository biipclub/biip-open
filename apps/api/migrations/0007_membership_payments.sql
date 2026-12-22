CREATE TABLE membership_orders (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  method TEXT NOT NULL,
  product_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'CREATING',
  provider_id TEXT UNIQUE,
  provider_subscription_id TEXT,
  checkout_url TEXT,
  pix_code TEXT,
  pix_image TEXT,
  expires_at INTEGER,
  created_at INTEGER NOT NULL,
  paid_at INTEGER,
  access_until INTEGER
);
CREATE INDEX membership_orders_user ON membership_orders(user_id, status);
CREATE UNIQUE INDEX membership_pending_method ON membership_orders(user_id, method) WHERE status IN ('CREATING', 'PENDING');
CREATE INDEX membership_paid_until ON membership_orders(user_id, method, status, access_until);
