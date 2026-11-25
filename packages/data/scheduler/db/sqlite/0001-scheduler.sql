CREATE TABLE scheduler_appointment_type (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  price_minor INTEGER NOT NULL DEFAULT 0 CHECK (price_minor >= 0),
  currency TEXT NOT NULL,
  min_notice_minutes INTEGER NOT NULL DEFAULT 120 CHECK (min_notice_minutes >= 0),
  max_horizon_days INTEGER NOT NULL DEFAULT 60 CHECK (max_horizon_days > 0),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX scheduler_appointment_type_active ON scheduler_appointment_type (active);

CREATE TABLE scheduler_availability_rule (
  id TEXT PRIMARY KEY NOT NULL,
  time_zone TEXT NOT NULL,
  weekday INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE scheduler_availability_exception (
  id TEXT PRIMARY KEY NOT NULL,
  time_zone TEXT NOT NULL,
  date TEXT NOT NULL,
  start_time TEXT,
  end_time TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX scheduler_availability_exception_date ON scheduler_availability_exception (date);

CREATE TABLE scheduler_appointment (
  id TEXT PRIMARY KEY NOT NULL,
  type_id TEXT NOT NULL REFERENCES scheduler_appointment_type (id),
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  time_zone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'booked' CHECK (status IN ('booked', 'cancelled')),
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_notes TEXT,
  manage_token_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  cancelled_at TEXT
);

CREATE UNIQUE INDEX scheduler_appointment_manage_token_unique ON scheduler_appointment (manage_token_hash);
CREATE INDEX scheduler_appointment_starts_at ON scheduler_appointment (starts_at);
CREATE INDEX scheduler_appointment_type_id ON scheduler_appointment (type_id);

CREATE TABLE scheduler_calendar_lock (
  id TEXT PRIMARY KEY NOT NULL,
  version INTEGER NOT NULL DEFAULT 0
);
