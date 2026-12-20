export default /* sql */ `
CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text NOT NULL UNIQUE,
  display_name  text NOT NULL,
  role          text NOT NULL CHECK (role IN ('animateur', 'direction')),
  password_hash text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE children (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL,
  birth_date date NOT NULL
);

CREATE TABLE activities (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title       text NOT NULL,
  starts_at   timestamptz NOT NULL,
  ends_at     timestamptz NOT NULL CHECK (ends_at > starts_at),
  capacity    integer NOT NULL CHECK (capacity > 0),
  staff_count integer NOT NULL CHECK (staff_count >= 0),
  status      text NOT NULL CHECK (status IN ('open', 'closed'))
);

CREATE TABLE enrollments (
  activity_id uuid NOT NULL REFERENCES activities (id) ON DELETE CASCADE,
  child_id    uuid NOT NULL REFERENCES children (id) ON DELETE CASCADE,
  age         integer NOT NULL,
  enrolled_by uuid NOT NULL REFERENCES users (id),
  enrolled_at timestamptz NOT NULL,
  PRIMARY KEY (activity_id, child_id)
);

CREATE INDEX enrollments_child_idx ON enrollments (child_id);
`;
