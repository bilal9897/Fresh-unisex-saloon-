-- Centralize active domain references on existing production domain freshsaloon.in
-- Migration to freshsalon.in remains inactive until domain purchase & approval.

UPDATE seo_pages
SET meta_description = 'Privacy notice, booking enquiry data handling, cookie consent controls, and analytics disclosures for Fresh Salon (https://freshsaloon.in).',
    updated_at = datetime('now')
WHERE route_path = '/privacy';
