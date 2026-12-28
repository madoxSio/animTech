export default /* sql */ `
CREATE TABLE direct_messages (
  id       uuid PRIMARY KEY,
  from_id  uuid NOT NULL REFERENCES users (id),
  to_id    uuid NOT NULL REFERENCES users (id),
  content  text NOT NULL,
  sent_at  timestamptz NOT NULL,
  read_at  timestamptz,
  CHECK (from_id <> to_id)
);

CREATE INDEX direct_messages_pair_idx
  ON direct_messages (LEAST(from_id, to_id), GREATEST(from_id, to_id), sent_at DESC);
CREATE INDEX direct_messages_unread_idx ON direct_messages (to_id, from_id) WHERE read_at IS NULL;
`;
