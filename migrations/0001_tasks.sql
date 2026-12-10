-- Tasks and questions for Yehor on /stats ("Что сделать"), written by the main Claude session
-- through Freelance/tools/ask.mjs and answered on the phone.
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created INTEGER NOT NULL,              -- ms
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  options TEXT NOT NULL DEFAULT '[]',    -- JSON array of quick answers, e.g. ["ок","нет"]
  kind TEXT NOT NULL DEFAULT 'question', -- question | action
  status TEXT NOT NULL DEFAULT 'open',   -- open | answered | done | cancelled
  answer TEXT NOT NULL DEFAULT '',
  answered_at INTEGER,                   -- ms
  read_at INTEGER                        -- ms, when answers.mjs / watch-answers.mjs picked the answer up
);
CREATE INDEX IF NOT EXISTS tasks_status ON tasks (status, id);
CREATE INDEX IF NOT EXISTS tasks_unread ON tasks (read_at, answered_at);
