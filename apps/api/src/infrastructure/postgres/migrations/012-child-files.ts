export default /* sql */ `
CREATE TABLE child_records (
  child_id   uuid PRIMARY KEY REFERENCES children (id) ON DELETE CASCADE,
  data       jsonb NOT NULL,
  updated_by uuid NOT NULL REFERENCES users (id),
  updated_at timestamptz NOT NULL
);

CREATE TABLE child_documents (
  id          uuid PRIMARY KEY,
  child_id    uuid NOT NULL REFERENCES children (id) ON DELETE CASCADE,
  kind        text NOT NULL CHECK (kind IN ('vaccines', 'insurance', 'family_quotient', 'photo')),
  file_name   text NOT NULL,
  mime        text NOT NULL,
  size        integer NOT NULL,
  data        bytea NOT NULL,
  uploaded_by uuid NOT NULL REFERENCES users (id),
  uploaded_at timestamptz NOT NULL
);

CREATE INDEX child_documents_child_idx ON child_documents (child_id);
`;
