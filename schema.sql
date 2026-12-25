CREATE TABLE IF NOT EXISTS views (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  label TEXT NOT NULL,
  event TEXT NOT NULL,
  view_date TEXT NOT NULL,
  view_time TEXT NOT NULL,
  day_of_week TEXT NOT NULL,
  tz TEXT NOT NULL,
  iso_utc TEXT NOT NULL,
  source TEXT NOT NULL,
  user_agent TEXT NOT NULL
);
