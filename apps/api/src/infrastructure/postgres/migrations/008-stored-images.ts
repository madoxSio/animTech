export default /* sql */ `
CREATE TABLE stored_images (
  key  text PRIMARY KEY,
  mime text NOT NULL,
  data bytea NOT NULL
);

INSERT INTO stored_images (key, mime, data)
SELECT 'messages/' || i.message_id, m.image_mime, i.data
FROM message_images i JOIN messages m ON m.id = i.message_id;

DROP TABLE message_images;
`;
