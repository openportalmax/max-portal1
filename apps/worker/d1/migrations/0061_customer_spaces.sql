CREATE TABLE customer_spaces (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customer_accounts(id),
  request_key TEXT NOT NULL,
  state_json TEXT NOT NULL CHECK(json_valid(state_json)),
  version INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(customer_id, request_key)
);
