INSERT INTO users (nama, email, password, role)
VALUES (
  'Administrator Dishub',
  'admin@dishubpekanbaru.go.id',
  '$2b$10$OU4GPEIkoCSGWB5lCtGH8.oWWx8Ke1MMZKIIO1b89xj.cH4xK1ypG',
  'admin'
)
ON CONFLICT (email) DO NOTHING;