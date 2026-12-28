-- Retain freshsaloon9257@gmail.com as primary salon owner administrator and add bilalsalmani9897@gmail.com as developer administrator.

INSERT INTO admin_users (email, display_name, role, permissions_json, is_active, created_at, updated_at)
VALUES (
  'bilalsalmani9897@gmail.com',
  'Bilal Salmani (Developer Admin)',
  'admin',
  '["manage_services","manage_gallery","manage_offers","manage_bookings","manage_settings","manage_seo","manage_gbp","manage_users","manage_backups"]',
  1,
  datetime('now'),
  datetime('now')
)
ON CONFLICT(email) DO UPDATE SET
  role = 'admin',
  permissions_json = excluded.permissions_json,
  is_active = 1,
  updated_at = datetime('now');
