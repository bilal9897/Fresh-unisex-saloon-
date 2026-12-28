-- Fresh Salon (https://freshsalon.in) — Verified Initial Seed Data
-- Source: https://freshsaloon.in/services & user-confirmed business settings.

INSERT OR IGNORE INTO site_settings (
  id,
  brand_name,
  sub_brand_name,
  tagline,
  headline,
  subheadline,
  phone,
  whatsapp_number,
  email,
  address_line,
  landmark,
  locality,
  region,
  postal_code,
  country,
  latitude,
  longitude,
  maps_embed_url,
  maps_place_url,
  google_review_url,
  instagram_handle,
  instagram_url,
  opening_time,
  closing_time,
  hours_display,
  special_hours_json,
  about_eyebrow,
  about_heading,
  about_summary,
  experience_stat,
  milestone_stat,
  team_stat,
  team_members_json,
  reviews_summary_json,
  hero_video_url,
  hero_desktop_image,
  hero_mobile_image,
  hero_placeholder_image,
  logo_url,
  og_image_url,
  booking_time_slots_json,
  content_version,
  updated_at
) VALUES (
  'default',
  'Fresh Salon',
  'Fresh Unisex Saloon',
  'WHERE PRECISION MEETS ARTISTRY',
  'Where precision meets artistry.',
  'Grooming crafted for the modern individual. 15+ years of expertise. Trusted by 50k+ happy clients.',
  '+91 81979 25360',
  '918197925360',
  '',
  'Opposite Hotel Roopa, Balmatta Road, Hampankatta',
  'Opposite Hotel Roopa',
  'Mangalore',
  'Karnataka',
  '575001',
  'IN',
  12.8697389,
  74.8452722,
  'https://www.google.com/maps/embed?pb=!1m17!1m12!1m3!1d3889.2969485567024!2d74.8452722!3d12.8697389!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m2!1m1!2zMTLCsDUyJzExLjEiTiA3NMKwNTAnNDMuMCJF!5e0!3m2!1sen!2sin!4v1738759296000!5m2!1sen!2sin',
  'https://www.google.com/maps/search/?api=1&query=12.8697389,74.8452722',
  'https://g.page/r/CS_Lg-PpHrxEEBM/review',
  '@aazam_fresh__salon',
  'https://www.instagram.com/aazam_fresh__salon?exln=aG0yYm95ZXNlMzRr',
  '08:30',
  '21:00',
  'Open Daily: 8:30 AM – 9:00 PM (Mon – Sun)',
  '[]',
  'ABOUT FRESH SALON',
  'Crafting confidence since day one',
  'Located in the heart of Hampankatta, Fresh Unisex Saloon blends master barbering artistry with modern styling trends. Precision haircuts, beard sculpting, and rejuvenating skin care for everyone.',
  '15+ Years Active',
  '50k+ Happy Clients',
  '06 Master Artists',
  '[]',
  '{"rating":4.9,"reviewCountLabel":"500+","items":[{"author":"Rahul Shetty","tag":"Regular Client","rating":5,"text":"The best haircut I''ve ever had. The attention to detail is remarkable, and the ambiance makes you feel like you''re getting a true luxury experience."},{"author":"Priya Nair","tag":"Hair Treatment","rating":5,"text":"Fresh Saloon has been my go-to for years. Their hair smoothening treatment transformed my hair completely. Highly recommend their stylists!"},{"author":"Avinash Kumar","tag":"Beard & Haircut","rating":5,"text":"Professional service, master barbers, and they understand modern styles without any hassle. Worth every rupee."},{"author":"Sneha Alva","tag":"Styling & Grooming","rating":5,"text":"Best unisex salon in Mangalore! Got my hair styling and beard sculpting done here. Exceptional team and top hygiene."}]}',
  '/videos/salon-tour.mp4',
  '/images/hero/hero-desktop.webp',
  '/images/hero/hero-mobile.webp',
  '/images/hero/salon-placeholder.webp',
  '/images/brand/fresh-logo.webp',
  '/images/brand/fresh-og-share.jpg',
  '["08:30 AM","09:00 AM","09:30 AM","10:00 AM","10:30 AM","11:00 AM","11:30 AM","12:00 PM","12:30 PM","02:00 PM","02:30 PM","03:00 PM","03:30 PM","04:00 PM","04:30 PM","05:00 PM","05:30 PM","06:00 PM","06:30 PM","07:00 PM","07:30 PM","08:00 PM","08:30 PM"]',
  1,
  datetime('now')
);

INSERT OR IGNORE INTO admin_users (email, display_name, role, permissions_json, is_active, created_at, updated_at)
VALUES (
  'freshsaloon9257@gmail.com',
  'Fresh Salon Owner',
  'admin',
  '["manage_services","manage_gallery","manage_offers","manage_bookings","manage_settings","manage_seo","manage_gbp","manage_users","manage_backups"]',
  1,
  datetime('now'),
  datetime('now')
);

INSERT OR IGNORE INTO gbp_connections (id, sync_mode, connection_status, updated_at)
VALUES ('default', 'website_only', 'disconnected', datetime('now'));

-- SEO Pages
INSERT OR IGNORE INTO seo_pages (route_path, title, meta_description, canonical_path, noindex, updated_at) VALUES
('/', 'Fresh Salon | Best Unisex Salon in Balmatta, Hampankatta, Mangalore', 'Fresh Salon (Fresh Unisex Saloon) in Balmatta, Hampankatta, Mangalore offers precision haircuts, beard styling, hair spa, keratin, hair botox, facials, and grooming daily 8:30 AM – 9:00 PM.', '/', 0, datetime('now')),
('/services', 'Services & Pricing | Fresh Salon — Fresh Unisex Saloon, Mangalore', 'Explore verified pricing for Haircuts, Shaving, Hair Treatments (Keratin, Botox, Smoothening), Face & Skin, Massage, and Grooming Packages at Fresh Salon, Balmatta, Mangalore.', '/services', 0, datetime('now')),
('/gallery', 'Lookbook & Work Gallery | Fresh Salon, Hampankatta, Mangalore', 'View real haircut transformations, beard sculpting photos, before-and-after results, and studio reels at Fresh Salon (Fresh Unisex Saloon), Mangalore.', '/gallery', 0, datetime('now')),
('/contact', 'Contact & Studio Location | Fresh Salon, Balmatta, Mangalore', 'Visit Fresh Salon (Fresh Unisex Saloon) Opposite Hotel Roopa, Balmatta Road, Hampankatta, Mangalore 575001. Open daily 8:30 AM – 9:00 PM. Call or WhatsApp +91 81979 25360.', '/contact', 0, datetime('now')),
('/privacy', 'Privacy Policy & Cookie Preferences | Fresh Salon, Mangalore', 'Privacy notice, booking enquiry data handling, cookie consent controls, and analytics disclosures for Fresh Salon (https://freshsaloon.in).', '/privacy', 0, datetime('now'));

-- Service Categories (5 verified categories from freshsaloon.in/services)
INSERT OR IGNORE INTO service_categories (
  id, slug, title, subtitle, badge, sort_order, is_published,
  seo_title, seo_description, intro_text, suitable_for, expectation_text, aftercare_text, image_url, created_at, updated_at
) VALUES
('cat-haircuts', 'haircuts', 'Haircuts', 'Classic & Modern Unisex Styles', 'UNISEX HAIRCUTS', 1, 1,
 'Haircuts & Beard Trim in Balmatta, Mangalore | Fresh Salon',
 'Precision haircuts for men, women, and kids plus beard trims and haircut combos starting at ₹50 at Fresh Salon, Balmatta Road, Hampankatta, Mangalore.',
 'Tailored scissor cuts, modern fades, kids styling, and beard trims designed to complement your head shape and everyday maintenance routine.',
 'Men, women, and kids looking for sharp everyday cuts, fades, layers, or clean beard shaping in Hampankatta, Mangalore.',
 'Each haircut begins with a complimentary consultation covering hair texture, crown direction, and styling preferences.',
 'Use light hold styling cream or matte clay and schedule tidy-ups every 3–5 weeks to maintain crisp silhouettes.',
 '/images/gallery/new-gallery-1.webp', datetime('now'), datetime('now')),

('cat-shaving', 'shaving', 'Shaving', 'Precision Razor & Beard Sculpting', 'GROOMING & SHAVE', 2, 1,
 'Hot Towel Shave & Beard Styling in Mangalore | Fresh Salon',
 'Clean shave, hot towel shave, beard styling, and head shave from ₹100 at Fresh Salon (Fresh Unisex Saloon), Hampankatta, Mangalore.',
 'Traditional hot towel prep, close razor work, and clean beard detailing in a hygienic unisex grooming lounge.',
 'Gentlemen seeking smooth shaves, soothing hot towel rituals, crisp beard lines, or full head shaves.',
 'Includes skin-softening lather, careful blade work, and soothing post-shave care to minimize irritation.',
 'Apply alcohol-free aftershave balm and avoid harsh exfoliants for 24 hours after a close razor shave.',
 '/images/gallery/new-gallery-2.webp', datetime('now'), datetime('now')),

('cat-hair-treatments', 'hair-treatments', 'Hair Treatments', 'Repair, Colour & Smoothing', 'HAIR CARE & COLOUR', 3, 1,
 'Keratin, Hair Botox, Smoothening & Colour in Mangalore | Fresh Salon',
 'Hair Smoothening (₹1,500), Hair Keratin (₹3,500), Hair Botox (₹4,000), Hair Spa (₹500), Dandruff Treatment, Hair Color & Highlights at Fresh Salon, Mangalore.',
 'Restorative hair treatments, anti-frizz smoothing, keratin infusions, scalp therapy, and vibrant hair colour.',
 'Clients managing frizz, dryness, dandruff, colour fading, or seeking glossy, manageable hair.',
 'Your stylist evaluates porosity and hair history first to calibrate product timing and heat protection.',
 'Use sulfate-free shampoo and heat protectant spray to extend keratin, botox, smoothening, and colour longevity.',
 '/images/gallery/gallery-3.webp', datetime('now'), datetime('now')),

('cat-face-skin', 'face-and-skin', 'Face & Skin', 'Clean Ups, Facials & Threading', 'SKIN CARE', 4, 1,
 'Facials, Clean Up, De-Tan & Threading in Mangalore | Fresh Salon',
 'Clean Up (₹400), Basic & Premium Facials (₹500–₹800), De-Tan (₹400), and Threading (₹30) at Fresh Salon, Balmatta, Mangalore.',
 'Targeted skin care treatments including deep-cleansing clean-ups, rejuvenating facials, sun de-tan, and precision threading.',
 'Men and women looking to brighten dull skin, remove tan, clear pores, or shape brows cleanly.',
 'Cleanse, gentle exfoliation, calming massage, and hydrating mask tailored to your skin comfort.',
 'Apply broad-spectrum sunscreen daily and avoid direct sun exposure immediately after de-tan or facial sessions.',
 '/images/gallery/new-gallery-3.webp', datetime('now'), datetime('now')),

('cat-massage', 'massage', 'Massage', 'Relaxing Head, Shoulder & Body Care', 'WELLNESS & RELAX', 5, 1,
 'Head Massage, Oil Massage & Body Massage in Mangalore | Fresh Salon',
 'Head Massage (₹100), Shoulder Massage (₹150), Oil Head Massage (₹200), and Full Body Massage (₹1,000) at Fresh Salon, Hampankatta, Mangalore.',
 'Unwind from work and travel stress with focused scalp, shoulder, oil, and full body relaxation massages.',
 'Anyone looking for quick tension relief or a full restorative massage session.',
 'Calm environment with measured pressure tailored to your comfort level.',
 'Stay hydrated after massage sessions to support relaxation and recovery.',
 '/images/gallery/gallery-1.webp', datetime('now'), datetime('now'));

-- Seeded Services (exact freshsaloon.in/services prices; editable in /admin)
INSERT OR IGNORE INTO services (id, category_id, slug, name, description, price_inr, original_price_inr, price_display, duration_minutes, is_popular, is_featured, is_published, sort_order, image_url, features_json, created_at, updated_at) VALUES
('svc-haircut-men', 'cat-haircuts', 'hair-cut-men', 'Hair Cut (Men)', 'Precision classic or modern men''s haircut tailored to face shape.', 100, NULL, '₹100', NULL, 1, 1, 1, 1, '/images/gallery/new-gallery-1.webp', '["Complimentary Consultation","Clean Neck Taper"]', datetime('now'), datetime('now')),
('svc-haircut-women', 'cat-haircuts', 'hair-cut-women', 'Hair Cut (Women)', 'Layered, bob, or signature women''s haircut with tidy finish.', 200, NULL, '₹200', NULL, 1, 1, 1, 2, '/images/gallery/gallery-1.webp', '["Complimentary Consultation","Face-Framing Precision"]', datetime('now'), datetime('now')),
('svc-haircut-kids', 'cat-haircuts', 'kids-hair-cut', 'Kids Hair Cut', 'Comfortable, neat haircut designed for children.', 80, NULL, '₹80', NULL, 0, 0, 1, 3, '/images/gallery/new-gallery-3.webp', '["Gentle Styling","Quick Session"]', datetime('now'), datetime('now')),
('svc-beard-trim', 'cat-haircuts', 'beard-trim', 'Beard Trim', 'Sharp beard trim and balanced neckline shaping.', 50, NULL, '₹50', NULL, 0, 1, 1, 4, '/images/gallery/new-gallery-2.webp', '["Precision Outline","Balanced Length"]', datetime('now'), datetime('now')),
('svc-haircut-beard', 'cat-haircuts', 'hair-cut-and-beard', 'Hair Cut + Beard', 'Complete men''s haircut paired with beard trim & shape-up.', 130, 150, '₹130', NULL, 1, 1, 1, 5, '/images/gallery/new-gallery-2.webp', '["Combo Value","Full Grooming Refresh"]', datetime('now'), datetime('now')),

('svc-clean-shave', 'cat-shaving', 'clean-shave', 'Clean Shave', 'Smooth close shave with gentle skin preparation.', 100, NULL, '₹100', NULL, 0, 0, 1, 1, '/images/gallery/gallery-2.webp', '["Sanitized Blade","Soothing Finish"]', datetime('now'), datetime('now')),
('svc-hot-towel-shave', 'cat-shaving', 'hot-towel-shave', 'Hot Towel Shave', 'Traditional warm towel compress followed by a close razor shave.', 150, NULL, '₹150', NULL, 1, 1, 1, 2, '/images/gallery/gallery-2.webp', '["Warm Towel Ritual","Skin Conditioning"]', datetime('now'), datetime('now')),
('svc-beard-styling', 'cat-shaving', 'beard-styling', 'Beard Styling', 'Detailed beard sculpting, cheek line razor edge, and finishing balm.', 100, NULL, '₹100', NULL, 0, 1, 1, 3, '/images/gallery/new-gallery-2.webp', '["Razor Line Detailing","Custom Shape"]', datetime('now'), datetime('now')),
('svc-head-shave', 'cat-shaving', 'head-shave', 'Head Shave', 'Clean, even head shave with soothing scalp care.', 100, NULL, '₹100', NULL, 0, 0, 1, 4, '/images/gallery/gallery-2.webp', '["Smooth Finish","Scalp Comfort"]', datetime('now'), datetime('now')),

('svc-hair-smoothening', 'cat-hair-treatments', 'hair-smoothening', 'Hair Smoothening', 'Sleek, frizz-free hair smoothening for effortless daily styling.', 1500, NULL, '₹1,500', NULL, 1, 1, 1, 1, '/images/gallery/gallery-3.webp', '["Frizz Control","Smooth Texture"]', datetime('now'), datetime('now')),
('svc-hair-keratin', 'cat-hair-treatments', 'hair-keratin', 'Hair Keratin', 'Protein-rich keratin smoothing treatment for shine and manageability.', 3500, NULL, '₹3,500', NULL, 1, 1, 1, 2, '/images/gallery/gallery-3.webp', '["Keratin Infusion","Humidity Protection"]', datetime('now'), datetime('now')),
('svc-hair-botox', 'cat-hair-treatments', 'hair-botox', 'Hair Botox', 'Deep restorative conditioning treatment for damaged or dry hair.', 4000, NULL, '₹4,000', NULL, 1, 1, 1, 3, '/images/gallery/gallery-3.webp', '["Intense Repair","Soft Glossy Finish"]', datetime('now'), datetime('now')),
('svc-hair-spa', 'cat-hair-treatments', 'hair-spa', 'Hair Spa', 'Nourishing hair mask, steam, and scalp massage for softness.', 500, NULL, '₹500', NULL, 0, 1, 1, 4, '/images/gallery/gallery-1.webp', '["Deep Hydration","Scalp Relaxation"]', datetime('now'), datetime('now')),
('svc-dandruff-treatment', 'cat-hair-treatments', 'dandruff-treatment', 'Dandruff Treatment', 'Clarifying scalp care targeting flakes and scalp buildup.', 400, NULL, '₹400', NULL, 0, 0, 1, 5, '/images/gallery/gallery-1.webp', '["Scalp Cleansing","Balanced Care"]', datetime('now'), datetime('now')),
('svc-hair-color', 'cat-hair-treatments', 'hair-color', 'Hair Color', 'Rich hair colouring and grey coverage tailored to your tone.', 300, NULL, '₹300', NULL, 0, 1, 1, 6, '/images/gallery/gallery-3.webp', '["Shade Consultation","Even Coverage"]', datetime('now'), datetime('now')),
('svc-hair-highlights', 'cat-hair-treatments', 'hair-highlights', 'Hair Highlights', 'Dimensional highlights to brighten and frame your hairstyle.', 800, NULL, '₹800', NULL, 0, 0, 1, 7, '/images/gallery/gallery-3.webp', '["Custom Placement","Tonal Blend"]', datetime('now'), datetime('now')),

('svc-clean-up', 'cat-face-skin', 'clean-up', 'Clean Up', 'Deep pore cleansing and quick skin refresh.', 400, NULL, '₹400', NULL, 0, 1, 1, 1, '/images/gallery/new-gallery-3.webp', '["Pore Cleansing","Fresh Glow"]', datetime('now'), datetime('now')),
('svc-facial-basic', 'cat-face-skin', 'facial-basic', 'Facial (Basic)', 'Essential cleansing, exfoliation, massage, and soothing mask.', 500, NULL, '₹500', NULL, 0, 1, 1, 2, '/images/gallery/new-gallery-3.webp', '["Gentle Exfoliation","Hydrating Mask"]', datetime('now'), datetime('now')),
('svc-facial-premium', 'cat-face-skin', 'facial-premium', 'Facial (Premium)', 'Upgraded multi-step facial for radiance and deep hydration.', 800, NULL, '₹800', NULL, 1, 1, 1, 3, '/images/gallery/new-gallery-3.webp', '["Multi-Step Care","Brightening Finish"]', datetime('now'), datetime('now')),
('svc-de-tan', 'cat-face-skin', 'de-tan', 'De-Tan', 'Targeted tan-removal pack to restore even skin tone.', 400, NULL, '₹400', NULL, 0, 0, 1, 4, '/images/gallery/new-gallery-3.webp', '["Even Tone","Sun Recovery"]', datetime('now'), datetime('now')),
('svc-threading', 'cat-face-skin', 'threading', 'Threading', 'Clean, symmetrical eyebrow or facial threading.', 30, NULL, '₹30', NULL, 0, 0, 1, 5, '/images/gallery/new-gallery-3.webp', '["Clean Arch","Quick Precision"]', datetime('now'), datetime('now')),

('svc-head-massage', 'cat-massage', 'head-massage', 'Head Massage', 'Relaxing dry or soothing head massage to relieve tension.', 100, NULL, '₹100', NULL, 0, 1, 1, 1, '/images/gallery/gallery-1.webp', '["Stress Relief","Quick Reset"]', datetime('now'), datetime('now')),
('svc-shoulder-massage', 'cat-massage', 'shoulder-massage', 'Shoulder Massage', 'Focused upper-back and shoulder tension release.', 150, NULL, '₹150', NULL, 0, 0, 1, 2, '/images/gallery/gallery-1.webp', '["Neck & Shoulder Relief"]', datetime('now'), datetime('now')),
('svc-oil-head-massage', 'cat-massage', 'oil-massage-head', 'Oil Massage (Head)', 'Nourishing warm oil scalp massage for relaxation and hair health.', 200, NULL, '₹200', NULL, 0, 1, 1, 3, '/images/gallery/gallery-1.webp', '["Nourishing Oil","Deep Calm"]', datetime('now'), datetime('now')),
('svc-full-body-massage', 'cat-massage', 'full-body-massage', 'Full Body Massage', 'Complete restorative full-body relaxation massage session.', 1000, NULL, '₹1,000', NULL, 1, 1, 1, 4, '/images/gallery/gallery-1.webp', '["Full Body Relaxation","Custom Pressure"]', datetime('now'), datetime('now'));

-- Package Deals (3 verified packages from freshsaloon.in/services)
INSERT OR IGNORE INTO packages (id, slug, badge, name, description, price_inr, original_price_inr, savings_text, duration_minutes, includes_json, image_url, is_published, sort_order, created_at, updated_at) VALUES
('pkg-essential-groom', 'essential-groom', 'BEST VALUE', 'Essential Groom', 'Hair Cut + Shave + Head Massage', 249, 300, 'Save ₹51', NULL, '["Hair Cut","Shave","Head Massage"]', '/images/gallery/new-gallery-1.webp', 1, 1, datetime('now'), datetime('now')),
('pkg-premium-groom', 'premium-groom', 'POPULAR PACKAGE', 'Premium Groom', 'Hair Cut + Hot Towel Shave + Facial + Head Massage', 699, 850, 'Save ₹151', NULL, '["Hair Cut","Hot Towel Shave","Facial","Head Massage"]', '/images/gallery/new-gallery-2.webp', 1, 2, datetime('now'), datetime('now')),
('pkg-complete-makeover', 'complete-makeover', 'SIGNATURE PACKAGE', 'Complete Makeover', 'Hair Cut + Beard Styling + Clean Up + Hair Spa + Massage', 999, 1250, 'Save ₹251', NULL, '["Hair Cut","Beard Styling","Clean Up","Hair Spa","Massage"]', '/images/gallery/new-gallery-3.webp', 1, 3, datetime('now'), datetime('now'));

-- Gallery Items (6 Photos + 6 Reels from freshsaloon.in/gallery)
INSERT OR IGNORE INTO gallery_items (id, title, media_type, category, description, media_url, poster_url, alt_text, is_featured, is_published, sort_order, created_at, updated_at) VALUES
('gal-photo-1', 'Signature Haircut & Styling', 'photo', 'Haircuts', 'Signature Curly Fade & Texture crafted at Fresh Salon, Balmatta, Mangalore.', '/images/gallery/new-gallery-1.webp', '', 'Signature Haircut and Curly Fade at Fresh Salon Mangalore', 1, 1, 1, datetime('now'), datetime('now')),
('gal-photo-2', 'Master Beard Sculpting', 'photo', 'Beard & Shave', 'Master Scissor & Fade Sculpting with sharp razor edge detailing.', '/images/gallery/new-gallery-2.webp', '', 'Master Beard Sculpting and Fade at Fresh Salon Mangalore', 1, 1, 2, datetime('now'), datetime('now')),
('gal-photo-3', 'Modern Texture & Fade', 'photo', 'Haircuts', 'Precision Taper & Back Profile crafted in our Hampankatta studio.', '/images/gallery/new-gallery-3.webp', '', 'Precision Taper and Back Profile haircut at Fresh Salon Mangalore', 1, 1, 3, datetime('now'), datetime('now')),
('gal-photo-4', 'Precision Hair Styling', 'photo', 'Haircuts', 'Tailored scissor layering and blow-dry finish.', '/images/gallery/gallery-1.webp', '', 'Precision Hair Styling at Fresh Salon Mangalore', 0, 1, 4, datetime('now'), datetime('now')),
('gal-photo-5', 'Beard Sculpting & Trim', 'photo', 'Beard & Shave', 'Clean beard contour and hot towel grooming experience.', '/images/gallery/gallery-2.webp', '', 'Beard Sculpting and Trim at Fresh Salon Mangalore', 0, 1, 5, datetime('now'), datetime('now')),
('gal-photo-6', 'Colour & Texture Treatment', 'photo', 'Hair Treatments', 'Glossy hair colour and restorative keratin texture finish.', '/images/gallery/gallery-3.webp', '', 'Hair Colour and Texture Treatment at Fresh Salon Mangalore', 0, 1, 6, datetime('now'), datetime('now')),

('gal-reel-1', 'Signature Cut & Styling Reel', 'video', 'Reels', 'Signature Salon Transformation Reel filmed at Fresh Salon, Hampankatta.', '/videos/reels/featured-reel.mp4', '/images/gallery/new-gallery-1.webp', 'Signature Cut and Styling Reel at Fresh Salon', 1, 1, 7, datetime('now'), datetime('now')),
('gal-reel-2', 'Fade & Hair Sculpting Transformation', 'video', 'Reels', 'Precision fade and textured crop transformation.', '/videos/reels/salon-reel-1.mp4', '/images/gallery/new-gallery-2.webp', 'Fade and Hair Sculpting Transformation Reel', 0, 1, 8, datetime('now'), datetime('now')),
('gal-reel-3', 'Precision Styling & Hair Cut Reel', 'video', 'Reels', 'Clean scissor work and styling session.', '/videos/reels/salon-reel-2.mp4', '/images/gallery/new-gallery-3.webp', 'Precision Styling and Hair Cut Reel', 0, 1, 9, datetime('now'), datetime('now')),
('gal-reel-4', 'Master Beard Grooming Reel', 'video', 'Reels', 'Hot towel shave and razor line-up showcase.', '/videos/reels/salon-reel-3.mp4', '/images/gallery/gallery-2.webp', 'Master Beard Grooming Reel', 0, 1, 10, datetime('now'), datetime('now')),
('gal-reel-5', 'Salon Ambience & Client Experience', 'video', 'Reels', 'Inside Fresh Unisex Saloon on Balmatta Road, Mangalore.', '/videos/reels/salon-reel-4.mp4', '/images/hero/salon-placeholder.webp', 'Fresh Salon Ambience and Client Experience Reel', 0, 1, 11, datetime('now'), datetime('now')),
('gal-reel-6', 'Fresh Saloon Master Groomers', 'video', 'Reels', 'Behind the chair with our grooming specialists in Mangalore.', '/videos/reels/salon-reel-5.mp4', '/images/gallery/gallery-1.webp', 'Fresh Salon Master Groomers Reel', 0, 1, 12, datetime('now'), datetime('now'));

-- Draft 301 Redirect Plan (inactive until domain migration is explicitly approved)
INSERT OR IGNORE INTO redirects (id, source_path, target_url, status_code, is_active, note, created_at, updated_at) VALUES
('redir-old-home', '/__migrate/freshsaloon.in/', 'https://freshsalon.in/', 301, 0, 'Domain migration: old root -> new root (activate only after migration approval)', datetime('now'), datetime('now')),
('redir-old-services', '/__migrate/freshsaloon.in/services', 'https://freshsalon.in/services', 301, 0, 'Domain migration: /services -> https://freshsalon.in/services', datetime('now'), datetime('now')),
('redir-old-gallery', '/__migrate/freshsaloon.in/gallery', 'https://freshsalon.in/gallery', 301, 0, 'Domain migration: /gallery -> https://freshsalon.in/gallery', datetime('now'), datetime('now')),
('redir-services-html', '/services.html', '/services', 301, 1, 'Clean URL canonicalization for /services.html', datetime('now'), datetime('now')),
('redir-gallery-html', '/gallery.html', '/gallery', 301, 1, 'Clean URL canonicalization for /gallery.html', datetime('now'), datetime('now'));
