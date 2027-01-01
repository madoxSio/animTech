export default /* sql */ `
ALTER TABLE children ADD COLUMN last_name text NOT NULL DEFAULT '';

UPDATE children SET last_name = fictif.last_name
FROM (VALUES
  ('Lina', 'Benali'),
  ('Noah', 'Martin'),
  ('Aya', 'Diallo'),
  ('Adam', 'Cherif'),
  ('Jade', 'Moreau'),
  ('Rayan', 'Haddad'),
  ('Inaya', 'Traoré'),
  ('Yanis', 'Belkacem'),
  ('Sofia', 'Ferreira'),
  ('Ilyes', 'Mansouri'),
  ('Maëlys', 'Petit'),
  ('Sacha', 'Lambert'),
  ('Nour', 'Saïdi'),
  ('Tom', 'Girard'),
  ('Lou', 'Fontaine'),
  ('Mia', 'Rodrigues'),
  ('Léo', 'Dubois'),
  ('Zoé', 'Mercier'),
  ('Eden', 'Cohen'),
  ('Lyam', 'Koné'),
  ('Ismaël', 'Sissoko')
) AS fictif (first_name, last_name)
WHERE children.first_name = fictif.first_name;

ALTER TABLE children ALTER COLUMN last_name DROP DEFAULT;
`;
