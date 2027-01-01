export default /* sql */ `
CREATE TABLE care_records (
  id            uuid PRIMARY KEY,
  child_id      uuid NOT NULL REFERENCES children (id) ON DELETE CASCADE,
  occurred_at   timestamptz NOT NULL,
  recorded_at   timestamptz NOT NULL,
  recorded_by   uuid NOT NULL REFERENCES users (id),
  circumstances text NOT NULL,
  care          text NOT NULL,
  medication    text,
  alert         boolean NOT NULL
);

CREATE INDEX care_records_occurred_idx ON care_records (occurred_at DESC);
CREATE INDEX care_records_child_idx ON care_records (child_id);

CREATE TABLE care_follow_ups (
  id         uuid PRIMARY KEY,
  record_id  uuid NOT NULL REFERENCES care_records (id) ON DELETE CASCADE,
  kind       text NOT NULL CHECK (kind IN ('samu_called', 'firefighters_came', 'family_informed', 'note')),
  text       text NOT NULL,
  author_id  uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL
);

CREATE INDEX care_follow_ups_record_idx ON care_follow_ups (record_id, created_at);

CREATE TABLE infirmary_info (
  only_row       boolean PRIMARY KEY DEFAULT true CHECK (only_row),
  structure_name text NOT NULL,
  manager        text NOT NULL,
  deputy         text NOT NULL,
  care_team      text NOT NULL,
  kit_location   text NOT NULL
);

ALTER TABLE notifications DROP CONSTRAINT notifications_kind_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_kind_check
  CHECK (kind IN ('message', 'enrollment', 'news', 'moderation', 'planning', 'infirmary'));
`;
