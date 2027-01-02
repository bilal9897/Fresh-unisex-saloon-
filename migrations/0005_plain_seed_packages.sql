-- Remove the original sample photos from the three seeded packages.
-- Preserve custom images, gallery objects, prices, and all other package data.
UPDATE site_settings
SET content_version = content_version + 1, updated_at = datetime('now')
WHERE id = 'default' AND EXISTS (
  SELECT 1 FROM packages WHERE
    (id = 'pkg-essential-groom' AND image_url = '/images/gallery/new-gallery-1.webp')
    OR (id = 'pkg-premium-groom' AND image_url = '/images/gallery/new-gallery-2.webp')
    OR (id = 'pkg-complete-makeover' AND image_url = '/images/gallery/new-gallery-3.webp')
);

UPDATE packages SET image_url = '', updated_at = datetime('now')
WHERE (id = 'pkg-essential-groom' AND image_url = '/images/gallery/new-gallery-1.webp')
   OR (id = 'pkg-premium-groom' AND image_url = '/images/gallery/new-gallery-2.webp')
   OR (id = 'pkg-complete-makeover' AND image_url = '/images/gallery/new-gallery-3.webp');
