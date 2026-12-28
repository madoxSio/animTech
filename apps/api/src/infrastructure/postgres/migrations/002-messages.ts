export default /* sql */ `
CREATE TABLE messages (
  id         uuid PRIMARY KEY,
  room_id    uuid NOT NULL REFERENCES activities (id) ON DELETE CASCADE,
  author_id  uuid NOT NULL REFERENCES users (id),
  content    text NOT NULL,
  sent_at    timestamptz NOT NULL
);

CREATE INDEX messages_room_sent_idx ON messages (room_id, sent_at DESC);
`;
