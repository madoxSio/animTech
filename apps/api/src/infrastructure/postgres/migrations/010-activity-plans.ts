export default /* sql */ `
CREATE TABLE activity_plans (
  id             uuid PRIMARY KEY,
  author_id      uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  week_start     date NOT NULL CHECK (extract(isodow FROM week_start) = 1),
  status         text NOT NULL CHECK (status IN ('draft', 'submitted', 'approved', 'changes_requested')),
  review_comment text,
  reviewed_by    uuid REFERENCES users (id) ON DELETE SET NULL,
  submitted_at   timestamptz,
  reviewed_at    timestamptz,
  version        integer NOT NULL,
  UNIQUE (author_id, week_start)
);

CREATE INDEX activity_plans_status_idx ON activity_plans (status, week_start);

CREATE TABLE activity_plan_items (
  id         uuid PRIMARY KEY,
  plan_id    uuid NOT NULL REFERENCES activity_plans (id) ON DELETE CASCADE,
  day        date NOT NULL,
  start_time time NOT NULL,
  end_time   time NOT NULL CHECK (end_time > start_time),
  title      text NOT NULL,
  location   text NOT NULL,
  age_group  text NOT NULL CHECK (age_group IN ('all', '3-5', '6-11', '12-17')),
  notes      text NOT NULL
);

CREATE INDEX activity_plan_items_plan_idx ON activity_plan_items (plan_id);

ALTER TABLE notifications DROP CONSTRAINT notifications_kind_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_kind_check
  CHECK (kind IN ('message', 'enrollment', 'news', 'moderation', 'planning', 'infirmary'));
`;
