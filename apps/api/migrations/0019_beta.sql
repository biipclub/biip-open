CREATE TABLE beta_tests (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  pitch TEXT NOT NULL,
  platform TEXT NOT NULL,
  missions TEXT NOT NULL,
  slots INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at INTEGER NOT NULL
);
CREATE INDEX beta_tests_open ON beta_tests (status, created_at);
CREATE INDEX beta_tests_owner ON beta_tests (owner_id, created_at);

CREATE TABLE beta_reports (
  id TEXT PRIMARY KEY,
  test_id TEXT NOT NULL,
  tester_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'doing',
  steps TEXT NOT NULL,
  bugs TEXT NOT NULL DEFAULT '[]',
  impression INTEGER,
  nps INTEGER,
  pay TEXT,
  summary TEXT NOT NULL DEFAULT '',
  useful INTEGER,
  started_at INTEGER NOT NULL,
  sent_at INTEGER
);
CREATE UNIQUE INDEX beta_reports_one ON beta_reports (test_id, tester_id);
CREATE INDEX beta_reports_tester ON beta_reports (tester_id, started_at);

CREATE TABLE beta_ledger (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  ref TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX beta_ledger_user ON beta_ledger (user_id);
CREATE UNIQUE INDEX beta_ledger_once ON beta_ledger (reason, ref);
