export default /* sql */ `
ALTER TABLE messages
  ADD COLUMN image_mime text CHECK (image_mime IN ('image/png', 'image/jpeg', 'image/webp', 'image/gif')),
  ADD COLUMN image_size integer;

CREATE TABLE message_images (
  message_id uuid PRIMARY KEY REFERENCES messages (id) ON DELETE CASCADE,
  data       bytea NOT NULL
);
`;
