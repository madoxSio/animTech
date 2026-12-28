export default /* sql */ `
CREATE TABLE room_bans (
  activity_id uuid NOT NULL REFERENCES activities (id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  banned_by   uuid NOT NULL REFERENCES users (id),
  reason      text,
  banned_at   timestamptz NOT NULL,
  PRIMARY KEY (activity_id, user_id)
);

ALTER TABLE notifications DROP CONSTRAINT notifications_kind_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_kind_check
  CHECK (kind IN ('message', 'enrollment', 'news', 'moderation'));
`;
