CREATE TABLE user_sessions (
  id uuid PRIMARY KEY,
  user_id int NOT NULL REFERENCES users ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX user_sessions_user ON user_sessions(user_id,expires_at);
CREATE INDEX user_sessions_expiry ON user_sessions(expires_at);
CREATE TABLE ai_imports (
  message_id int NOT NULL REFERENCES ai_messages ON DELETE CASCADE,
  kind text NOT NULL CHECK(kind IN ('tasks','milestones','documents')),
  imported_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(message_id,kind)
);
