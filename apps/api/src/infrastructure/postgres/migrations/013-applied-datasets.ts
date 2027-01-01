export default /* sql */ `
CREATE TABLE applied_datasets (
  name       text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);
`;
