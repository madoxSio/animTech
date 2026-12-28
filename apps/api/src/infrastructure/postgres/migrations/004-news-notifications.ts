export default /* sql */ `
CREATE TABLE news (
  id           uuid PRIMARY KEY,
  title        text NOT NULL,
  body         text NOT NULL,
  author_id    uuid NOT NULL REFERENCES users (id),
  published_at timestamptz NOT NULL
);

CREATE INDEX news_published_idx ON news (published_at DESC);

CREATE TABLE notifications (
  id         uuid PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind       text NOT NULL CHECK (kind IN ('message', 'enrollment', 'news')),
  text       text NOT NULL,
  link       text NOT NULL,
  created_at timestamptz NOT NULL,
  read_at    timestamptz
);

CREATE INDEX notifications_user_idx ON notifications (user_id, created_at DESC);

CREATE TABLE room_followers (
  activity_id uuid NOT NULL REFERENCES activities (id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  PRIMARY KEY (activity_id, user_id)
);
`;
