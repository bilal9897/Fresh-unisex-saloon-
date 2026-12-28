import {
  GalleryRecord,
  PackageRecord,
  SeoPageRecord,
  ServiceCategoryRecord,
  ServiceRecord,
  SiteSettings,
} from './types';

export const FALLBACK_SITE_SETTINGS: SiteSettings = {
  id: 'default',
  brandName: 'Fresh Salon',
  subBrandName: 'Fresh Unisex Saloon',
  tagline: 'WHERE PRECISION MEETS ARTISTRY',
  headline: 'Where precision meets artistry.',
  subheadline:
    'Grooming crafted for the modern individual. 15+ years of expertise. Trusted by 50k+ happy clients.',
  phone: '+91 81979 25360',
  whatsappNumber: '918197925360',
  email: '',
  addressLine: 'Opposite Hotel Roopa, Balmatta Road, Hampankatta',
  landmark: 'Opposite Hotel Roopa',
  locality: 'Mangalore',
  region: 'Karnataka',
  postalCode: '575001',
  country: 'IN',
  latitude: 12.8697389,
  longitude: 74.8452722,
  mapsEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m17!1m12!1m3!1d3889.2969485567024!2d74.8452722!3d12.8697389!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m2!1m1!2zMTLCsDUyJzExLjEiTiA3NMKwNTAnNDMuMCJF!5e0!3m2!1sen!2sin!4v1738759296000!5m2!1sen!2sin',
  mapsPlaceUrl: 'https://www.google.com/maps/search/?api=1&query=12.8697389,74.8452722',
  googleReviewUrl: 'https://g.page/r/CS_Lg-PpHrxEEBM/review',
  instagramHandle: '@aazam_fresh__salon',
  instagramUrl: 'https://www.instagram.com/aazam_fresh__salon?exln=aG0yYm95ZXNlMzRr',
  openingTime: '08:30',
  closingTime: '21:00',
  hoursDisplay: 'Open Daily: 8:30 AM – 9:00 PM (Mon – Sun)',
  specialHours: [],
  aboutEyebrow: 'ABOUT FRESH SALON',
  aboutHeading: 'Crafting confidence since day one',
  aboutSummary:
    'Located in the heart of Hampankatta, Fresh Unisex Saloon blends master barbering artistry with modern styling trends. Precision haircuts, beard sculpting, and rejuvenating skin care for everyone.',
  experienceStat: '15+ Years Active',
  milestoneStat: '50k+ Happy Clients',
  teamStat: '06 Master Artists',
  teamMembers: [],
  reviewsSummary: {
    rating: 4.9,
    reviewCountLabel: '500+',
    items: [
      {
        author: 'Rahul Shetty',
        tag: 'Regular Client',
        rating: 5,
        text: "The best haircut I've ever had. The attention to detail is remarkable, and the ambiance makes you feel like you're getting a true luxury experience.",
      },
      {
        author: 'Priya Nair',
        tag: 'Hair Treatment',
        rating: 5,
        text: 'Fresh Saloon has been my go-to for years. Their hair smoothening treatment transformed my hair completely. Highly recommend their stylists!',
      },
      {
        author: 'Avinash Kumar',
        tag: 'Beard & Haircut',
        rating: 5,
        text: 'Professional service, master barbers, and they understand modern styles without any hassle. Worth every rupee.',
      },
      {
        author: 'Sneha Alva',
        tag: 'Styling & Grooming',
        rating: 5,
        text: 'Best unisex salon in Mangalore! Got my hair styling and beard sculpting done here. Exceptional team and top hygiene.',
      },
    ],
  },
  heroVideoUrl: '/videos/salon-tour.mp4',
  heroDesktopImage: '/images/hero/hero-desktop.webp',
  heroMobileImage: '/images/hero/hero-mobile.webp',
  heroPlaceholderImage: '/images/hero/salon-placeholder.webp',
  logoUrl: '/images/brand/fresh-logo.webp',
  ogImageUrl: '/images/brand/fresh-og-share.jpg',
  bookingTimeSlots: [
    '08:30 AM', '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
    '12:00 PM', '12:30 PM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM',
    '04:30 PM', '05:00 PM', '05:30 PM', '06:00 PM', '06:30 PM', '07:00 PM', '07:30 PM',
    '08:00 PM', '08:30 PM',
  ],
  contentVersion: 1,
  updatedAt: '2026-12-27T00:00:00Z',
};

export const FALLBACK_SEO_PAGES: SeoPageRecord[] = [
  {
    routePath: '/',
    title: 'Fresh Salon | Best Unisex Salon in Balmatta, Hampankatta, Mangalore',
    metaDescription:
      'Fresh Salon (Fresh Unisex Saloon) in Balmatta, Hampankatta, Mangalore offers precision haircuts, beard styling, hair spa, keratin, hair botox, facials, and grooming daily 8:30 AM – 9:00 PM.',
    ogTitle: '',
    ogDescription: '',
    ogImage: '',
    canonicalPath: '/',
    noindex: false,
    updatedAt: '2026-12-27T00:00:00Z',
  },
  {
    routePath: '/services',
    title: 'Services & Pricing | Fresh Salon — Fresh Unisex Saloon, Mangalore',
    metaDescription:
      'Explore verified pricing for Haircuts, Shaving, Hair Treatments (Keratin, Botox, Smoothening), Face & Skin, Massage, and Grooming Packages at Fresh Salon, Balmatta, Mangalore.',
    ogTitle: '',
    ogDescription: '',
    ogImage: '',
    canonicalPath: '/services',
    noindex: false,
    updatedAt: '2026-12-27T00:00:00Z',
  },
  {
    routePath: '/gallery',
    title: 'Lookbook & Work Gallery | Fresh Salon, Hampankatta, Mangalore',
    metaDescription:
      'View real haircut transformations, beard sculpting photos, before-and-after results, and studio reels at Fresh Salon (Fresh Unisex Saloon), Mangalore.',
    ogTitle: '',
    ogDescription: '',
    ogImage: '',
    canonicalPath: '/gallery',
    noindex: false,
    updatedAt: '2026-12-27T00:00:00Z',
  },
  {
    routePath: '/contact',
    title: 'Contact & Studio Location | Fresh Salon, Balmatta, Mangalore',
    metaDescription:
      'Visit Fresh Salon (Fresh Unisex Saloon) Opposite Hotel Roopa, Balmatta Road, Hampankatta, Mangalore 575001. Open daily 8:30 AM – 9:00 PM. Call or WhatsApp +91 81979 25360.',
    ogTitle: '',
    ogDescription: '',
    ogImage: '',
    canonicalPath: '/contact',
    noindex: false,
    updatedAt: '2026-12-27T00:00:00Z',
  },
  {
    routePath: '/privacy',
    title: 'Privacy Policy & Cookie Preferences | Fresh Salon, Mangalore',
    metaDescription:
      'Privacy notice, booking enquiry data handling, cookie consent controls, and analytics disclosures for Fresh Salon (https://freshsaloon.in).',
    ogTitle: '',
    ogDescription: '',
    ogImage: '',
    canonicalPath: '/privacy',
    noindex: false,
    updatedAt: '2026-12-27T00:00:00Z',
  },
];

export const FALLBACK_CATEGORIES: ServiceCategoryRecord[] = [
  {
    id: 'cat-haircuts',
    slug: 'haircuts',
    title: 'Haircuts',
    subtitle: 'Classic & Modern Unisex Styles',
    badge: 'UNISEX HAIRCUTS',
    sortOrder: 1,
    isPublished: true,
    seoTitle: 'Haircuts & Beard Trim in Balmatta, Mangalore | Fresh Salon',
    seoDescription:
      'Precision haircuts for men, women, and kids plus beard trims and haircut combos starting at ₹50 at Fresh Salon, Balmatta Road, Hampankatta, Mangalore.',
    introText:
      'Tailored scissor cuts, modern fades, kids styling, and beard trims designed to complement your head shape and everyday maintenance routine.',
    suitableFor:
      'Men, women, and kids looking for sharp everyday cuts, fades, layers, or clean beard shaping in Hampankatta, Mangalore.',
    expectationText:
      'Each haircut begins with a complimentary consultation covering hair texture, crown direction, and styling preferences.',
    aftercareText:
      'Use light hold styling cream or matte clay and schedule tidy-ups every 3–5 weeks to maintain crisp silhouettes.',
    imageUrl: '/images/gallery/new-gallery-1.webp',
  },
  {
    id: 'cat-shaving',
    slug: 'shaving',
    title: 'Shaving',
    subtitle: 'Precision Razor & Beard Sculpting',
    badge: 'GROOMING & SHAVE',
    sortOrder: 2,
    isPublished: true,
    seoTitle: 'Hot Towel Shave & Beard Styling in Mangalore | Fresh Salon',
    seoDescription:
      'Clean shave, hot towel shave, beard styling, and head shave from ₹100 at Fresh Salon (Fresh Unisex Saloon), Hampankatta, Mangalore.',
    introText:
      'Traditional hot towel prep, close razor work, and clean beard detailing in a hygienic unisex grooming lounge.',
    suitableFor:
      'Gentlemen seeking smooth shaves, soothing hot towel rituals, crisp beard lines, or full head shaves.',
    expectationText:
      'Includes skin-softening lather, careful blade work, and soothing post-shave care to minimize irritation.',
    aftercareText:
      'Apply alcohol-free aftershave balm and avoid harsh exfoliants for 24 hours after a close razor shave.',
    imageUrl: '/images/gallery/new-gallery-2.webp',
  },
  {
    id: 'cat-hair-treatments',
    slug: 'hair-treatments',
    title: 'Hair Treatments',
    subtitle: 'Repair, Colour & Smoothing',
    badge: 'HAIR CARE & COLOUR',
    sortOrder: 3,
    isPublished: true,
    seoTitle: 'Keratin, Hair Botox, Smoothening & Colour in Mangalore | Fresh Salon',
    seoDescription:
      'Hair Smoothening (₹1,500), Hair Keratin (₹3,500), Hair Botox (₹4,000), Hair Spa (₹500), Dandruff Treatment, Hair Color & Highlights at Fresh Salon, Mangalore.',
    introText:
      'Restorative hair treatments, anti-frizz smoothing, keratin infusions, scalp therapy, and vibrant hair colour.',
    suitableFor:
      'Clients managing frizz, dryness, dandruff, colour fading, or seeking glossy, manageable hair.',
    expectationText:
      'Your stylist evaluates porosity and hair history first to calibrate product timing and heat protection.',
    aftercareText:
      'Use sulfate-free shampoo and heat protectant spray to extend keratin, botox, smoothening, and colour longevity.',
    imageUrl: '/images/gallery/gallery-3.webp',
  },
  {
    id: 'cat-face-skin',
    slug: 'face-and-skin',
    title: 'Face & Skin',
    subtitle: 'Clean Ups, Facials & Threading',
    badge: 'SKIN CARE',
    sortOrder: 4,
    isPublished: true,
    seoTitle: 'Facials, Clean Up, De-Tan & Threading in Mangalore | Fresh Salon',
    seoDescription:
      'Clean Up (₹400), Basic & Premium Facials (₹500–₹800), De-Tan (₹400), and Threading (₹30) at Fresh Salon, Balmatta, Mangalore.',
    introText:
      'Targeted skin care treatments including deep-cleansing clean-ups, rejuvenating facials, sun de-tan, and precision threading.',
    suitableFor:
      'Men and women looking to brighten dull skin, remove tan, clear pores, or shape brows cleanly.',
    expectationText:
      'Cleanse, gentle exfoliation, calming massage, and hydrating mask tailored to your skin comfort.',
    aftercareText:
      'Apply broad-spectrum sunscreen daily and avoid direct sun exposure immediately after de-tan or facial sessions.',
    imageUrl: '/images/gallery/new-gallery-3.webp',
  },
  {
    id: 'cat-massage',
    slug: 'massage',
    title: 'Massage',
    subtitle: 'Relaxing Head, Shoulder & Body Care',
    badge: 'WELLNESS & RELAX',
    sortOrder: 5,
    isPublished: true,
    seoTitle: 'Head Massage, Oil Massage & Body Massage in Mangalore | Fresh Salon',
    seoDescription:
      'Head Massage (₹100), Shoulder Massage (₹150), Oil Head Massage (₹200), and Full Body Massage (₹1,000) at Fresh Salon, Hampankatta, Mangalore.',
    introText:
      'Unwind from work and travel stress with focused scalp, shoulder, oil, and full body relaxation massages.',
    suitableFor: 'Anyone looking for quick tension relief or a full restorative massage session.',
    expectationText: 'Calm environment with measured pressure tailored to your comfort level.',
    aftercareText: 'Stay hydrated after massage sessions to support relaxation and recovery.',
    imageUrl: '/images/gallery/gallery-1.webp',
  },
];

export const FALLBACK_SERVICES: ServiceRecord[] = [
  { id: 'svc-haircut-men', categoryId: 'cat-haircuts', slug: 'hair-cut-men', name: 'Hair Cut (Men)', description: "Precision classic or modern men's haircut tailored to face shape.", priceInr: 100, originalPriceInr: null, priceDisplay: '₹100', durationMinutes: null, isPopular: true, isFeatured: true, isPublished: true, sortOrder: 1, imageUrl: '/images/gallery/new-gallery-1.webp', features: ['Complimentary Consultation', 'Clean Neck Taper'] },
  { id: 'svc-haircut-women', categoryId: 'cat-haircuts', slug: 'hair-cut-women', name: 'Hair Cut (Women)', description: "Layered, bob, or signature women's haircut with tidy finish.", priceInr: 200, originalPriceInr: null, priceDisplay: '₹200', durationMinutes: null, isPopular: true, isFeatured: true, isPublished: true, sortOrder: 2, imageUrl: '/images/gallery/gallery-1.webp', features: ['Complimentary Consultation', 'Face-Framing Precision'] },
  { id: 'svc-haircut-kids', categoryId: 'cat-haircuts', slug: 'kids-hair-cut', name: 'Kids Hair Cut', description: 'Comfortable, neat haircut designed for children.', priceInr: 80, originalPriceInr: null, priceDisplay: '₹80', durationMinutes: null, isPopular: false, isFeatured: false, isPublished: true, sortOrder: 3, imageUrl: '/images/gallery/new-gallery-3.webp', features: ['Gentle Styling', 'Quick Session'] },
  { id: 'svc-beard-trim', categoryId: 'cat-haircuts', slug: 'beard-trim', name: 'Beard Trim', description: 'Sharp beard trim and balanced neckline shaping.', priceInr: 50, originalPriceInr: null, priceDisplay: '₹50', durationMinutes: null, isPopular: false, isFeatured: true, isPublished: true, sortOrder: 4, imageUrl: '/images/gallery/new-gallery-2.webp', features: ['Precision Outline', 'Balanced Length'] },
  { id: 'svc-haircut-beard', categoryId: 'cat-haircuts', slug: 'hair-cut-and-beard', name: 'Hair Cut + Beard', description: "Complete men's haircut paired with beard trim & shape-up.", priceInr: 130, originalPriceInr: 150, priceDisplay: '₹130', durationMinutes: null, isPopular: true, isFeatured: true, isPublished: true, sortOrder: 5, imageUrl: '/images/gallery/new-gallery-2.webp', features: ['Combo Value', 'Full Grooming Refresh'] },

  { id: 'svc-clean-shave', categoryId: 'cat-shaving', slug: 'clean-shave', name: 'Clean Shave', description: 'Smooth close shave with gentle skin preparation.', priceInr: 100, originalPriceInr: null, priceDisplay: '₹100', durationMinutes: null, isPopular: false, isFeatured: false, isPublished: true, sortOrder: 1, imageUrl: '/images/gallery/gallery-2.webp', features: ['Sanitized Blade', 'Soothing Finish'] },
  { id: 'svc-hot-towel-shave', categoryId: 'cat-shaving', slug: 'hot-towel-shave', name: 'Hot Towel Shave', description: 'Traditional warm towel compress followed by a close razor shave.', priceInr: 150, originalPriceInr: null, priceDisplay: '₹150', durationMinutes: null, isPopular: true, isFeatured: true, isPublished: true, sortOrder: 2, imageUrl: '/images/gallery/gallery-2.webp', features: ['Warm Towel Ritual', 'Skin Conditioning'] },
  { id: 'svc-beard-styling', categoryId: 'cat-shaving', slug: 'beard-styling', name: 'Beard Styling', description: 'Detailed beard sculpting, cheek line razor edge, and finishing balm.', priceInr: 100, originalPriceInr: null, priceDisplay: '₹100', durationMinutes: null, isPopular: false, isFeatured: true, isPublished: true, sortOrder: 3, imageUrl: '/images/gallery/new-gallery-2.webp', features: ['Razor Line Detailing', 'Custom Shape'] },
  { id: 'svc-head-shave', categoryId: 'cat-shaving', slug: 'head-shave', name: 'Head Shave', description: 'Clean, even head shave with soothing scalp care.', priceInr: 100, originalPriceInr: null, priceDisplay: '₹100', durationMinutes: null, isPopular: false, isFeatured: false, isPublished: true, sortOrder: 4, imageUrl: '/images/gallery/gallery-2.webp', features: ['Smooth Finish', 'Scalp Comfort'] },

  { id: 'svc-hair-smoothening', categoryId: 'cat-hair-treatments', slug: 'hair-smoothening', name: 'Hair Smoothening', description: 'Sleek, frizz-free hair smoothening for effortless daily styling.', priceInr: 1500, originalPriceInr: null, priceDisplay: '₹1,500', durationMinutes: null, isPopular: true, isFeatured: true, isPublished: true, sortOrder: 1, imageUrl: '/images/gallery/gallery-3.webp', features: ['Frizz Control', 'Smooth Texture'] },
  { id: 'svc-hair-keratin', categoryId: 'cat-hair-treatments', slug: 'hair-keratin', name: 'Hair Keratin', description: 'Protein-rich keratin smoothing treatment for shine and manageability.', priceInr: 3500, originalPriceInr: null, priceDisplay: '₹3,500', durationMinutes: null, isPopular: true, isFeatured: true, isPublished: true, sortOrder: 2, imageUrl: '/images/gallery/gallery-3.webp', features: ['Keratin Infusion', 'Humidity Protection'] },
  { id: 'svc-hair-botox', categoryId: 'cat-hair-treatments', slug: 'hair-botox', name: 'Hair Botox', description: 'Deep restorative conditioning treatment for damaged or dry hair.', priceInr: 4000, originalPriceInr: null, priceDisplay: '₹4,000', durationMinutes: null, isPopular: true, isFeatured: true, isPublished: true, sortOrder: 3, imageUrl: '/images/gallery/gallery-3.webp', features: ['Intense Repair', 'Soft Glossy Finish'] },
  { id: 'svc-hair-spa', categoryId: 'cat-hair-treatments', slug: 'hair-spa', name: 'Hair Spa', description: 'Nourishing hair mask, steam, and scalp massage for softness.', priceInr: 500, originalPriceInr: null, priceDisplay: '₹500', durationMinutes: null, isPopular: false, isFeatured: true, isPublished: true, sortOrder: 4, imageUrl: '/images/gallery/gallery-1.webp', features: ['Deep Hydration', 'Scalp Relaxation'] },
  { id: 'svc-dandruff-treatment', categoryId: 'cat-hair-treatments', slug: 'dandruff-treatment', name: 'Dandruff Treatment', description: 'Clarifying scalp care targeting flakes and scalp buildup.', priceInr: 400, originalPriceInr: null, priceDisplay: '₹400', durationMinutes: null, isPopular: false, isFeatured: false, isPublished: true, sortOrder: 5, imageUrl: '/images/gallery/gallery-1.webp', features: ['Scalp Cleansing', 'Balanced Care'] },
  { id: 'svc-hair-color', categoryId: 'cat-hair-treatments', slug: 'hair-color', name: 'Hair Color', description: 'Rich hair colouring and grey coverage tailored to your tone.', priceInr: 300, originalPriceInr: null, priceDisplay: '₹300', durationMinutes: null, isPopular: false, isFeatured: true, isPublished: true, sortOrder: 6, imageUrl: '/images/gallery/gallery-3.webp', features: ['Shade Consultation', 'Even Coverage'] },
  { id: 'svc-hair-highlights', categoryId: 'cat-hair-treatments', slug: 'hair-highlights', name: 'Hair Highlights', description: 'Dimensional highlights to brighten and frame your hairstyle.', priceInr: 800, originalPriceInr: null, priceDisplay: '₹800', durationMinutes: null, isPopular: false, isFeatured: false, isPublished: true, sortOrder: 7, imageUrl: '/images/gallery/gallery-3.webp', features: ['Custom Placement', 'Tonal Blend'] },

  { id: 'svc-clean-up', categoryId: 'cat-face-skin', slug: 'clean-up', name: 'Clean Up', description: 'Deep pore cleansing and quick skin refresh.', priceInr: 400, originalPriceInr: null, priceDisplay: '₹400', durationMinutes: null, isPopular: false, isFeatured: true, isPublished: true, sortOrder: 1, imageUrl: '/images/gallery/new-gallery-3.webp', features: ['Pore Cleansing', 'Fresh Glow'] },
  { id: 'svc-facial-basic', categoryId: 'cat-face-skin', slug: 'facial-basic', name: 'Facial (Basic)', description: 'Essential cleansing, exfoliation, massage, and soothing mask.', priceInr: 500, originalPriceInr: null, priceDisplay: '₹500', durationMinutes: null, isPopular: false, isFeatured: true, isPublished: true, sortOrder: 2, imageUrl: '/images/gallery/new-gallery-3.webp', features: ['Gentle Exfoliation', 'Hydrating Mask'] },
  { id: 'svc-facial-premium', categoryId: 'cat-face-skin', slug: 'facial-premium', name: 'Facial (Premium)', description: 'Upgraded multi-step facial for radiance and deep hydration.', priceInr: 800, originalPriceInr: null, priceDisplay: '₹800', durationMinutes: null, isPopular: true, isFeatured: true, isPublished: true, sortOrder: 3, imageUrl: '/images/gallery/new-gallery-3.webp', features: ['Multi-Step Care', 'Brightening Finish'] },
  { id: 'svc-de-tan', categoryId: 'cat-face-skin', slug: 'de-tan', name: 'De-Tan', description: 'Targeted tan-removal pack to restore even skin tone.', priceInr: 400, originalPriceInr: null, priceDisplay: '₹400', durationMinutes: null, isPopular: false, isFeatured: false, isPublished: true, sortOrder: 4, imageUrl: '/images/gallery/new-gallery-3.webp', features: ['Even Tone', 'Sun Recovery'] },
  { id: 'svc-threading', categoryId: 'cat-face-skin', slug: 'threading', name: 'Threading', description: 'Clean, symmetrical eyebrow or facial threading.', priceInr: 30, originalPriceInr: null, priceDisplay: '₹30', durationMinutes: null, isPopular: false, isFeatured: false, isPublished: true, sortOrder: 5, imageUrl: '/images/gallery/new-gallery-3.webp', features: ['Clean Arch', 'Quick Precision'] },

  { id: 'svc-head-massage', categoryId: 'cat-massage', slug: 'head-massage', name: 'Head Massage', description: 'Relaxing dry or soothing head massage to relieve tension.', priceInr: 100, originalPriceInr: null, priceDisplay: '₹100', durationMinutes: null, isPopular: false, isFeatured: true, isPublished: true, sortOrder: 1, imageUrl: '/images/gallery/gallery-1.webp', features: ['Stress Relief', 'Quick Reset'] },
  { id: 'svc-shoulder-massage', categoryId: 'cat-massage', slug: 'shoulder-massage', name: 'Shoulder Massage', description: 'Focused upper-back and shoulder tension release.', priceInr: 150, originalPriceInr: null, priceDisplay: '₹150', durationMinutes: null, isPopular: false, isFeatured: false, isPublished: true, sortOrder: 2, imageUrl: '/images/gallery/gallery-1.webp', features: ['Neck & Shoulder Relief'] },
  { id: 'svc-oil-head-massage', categoryId: 'cat-massage', slug: 'oil-massage-head', name: 'Oil Massage (Head)', description: 'Nourishing warm oil scalp massage for relaxation and hair health.', priceInr: 200, originalPriceInr: null, priceDisplay: '₹200', durationMinutes: null, isPopular: false, isFeatured: true, isPublished: true, sortOrder: 3, imageUrl: '/images/gallery/gallery-1.webp', features: ['Nourishing Oil', 'Deep Calm'] },
  { id: 'svc-full-body-massage', categoryId: 'cat-massage', slug: 'full-body-massage', name: 'Full Body Massage', description: 'Complete restorative full-body relaxation massage session.', priceInr: 1000, originalPriceInr: null, priceDisplay: '₹1,000', durationMinutes: null, isPopular: true, isFeatured: true, isPublished: true, sortOrder: 4, imageUrl: '/images/gallery/gallery-1.webp', features: ['Full Body Relaxation', 'Custom Pressure'] },
];

export const FALLBACK_PACKAGES: PackageRecord[] = [
  { id: 'pkg-essential-groom', slug: 'essential-groom', badge: 'BEST VALUE', name: 'Essential Groom', description: 'Hair Cut + Shave + Head Massage', priceInr: 249, originalPriceInr: 300, savingsText: 'Save ₹51', durationMinutes: null, includes: ['Hair Cut', 'Shave', 'Head Massage'], imageUrl: '/images/gallery/new-gallery-1.webp', isPublished: true, sortOrder: 1 },
  { id: 'pkg-premium-groom', slug: 'premium-groom', badge: 'POPULAR PACKAGE', name: 'Premium Groom', description: 'Hair Cut + Hot Towel Shave + Facial + Head Massage', priceInr: 699, originalPriceInr: 850, savingsText: 'Save ₹151', durationMinutes: null, includes: ['Hair Cut', 'Hot Towel Shave', 'Facial', 'Head Massage'], imageUrl: '/images/gallery/new-gallery-2.webp', isPublished: true, sortOrder: 2 },
  { id: 'pkg-complete-makeover', slug: 'complete-makeover', badge: 'SIGNATURE PACKAGE', name: 'Complete Makeover', description: 'Hair Cut + Beard Styling + Clean Up + Hair Spa + Massage', priceInr: 999, originalPriceInr: 1250, savingsText: 'Save ₹251', durationMinutes: null, includes: ['Hair Cut', 'Beard Styling', 'Clean Up', 'Hair Spa', 'Massage'], imageUrl: '/images/gallery/new-gallery-3.webp', isPublished: true, sortOrder: 3 },
];

export const FALLBACK_GALLERY: GalleryRecord[] = [
  { id: 'gal-photo-1', title: 'Signature Haircut & Styling', mediaType: 'photo', category: 'Haircuts', description: 'Signature Curly Fade & Texture crafted at Fresh Salon, Balmatta, Mangalore.', mediaUrl: '/images/gallery/new-gallery-1.webp', posterUrl: '', altText: 'Signature Haircut and Curly Fade at Fresh Salon Mangalore', r2Key: '', mimeType: 'image/webp', fileSize: 0, width: null, height: null, isFeatured: true, isPublished: true, sortOrder: 1 },
  { id: 'gal-photo-2', title: 'Master Beard Sculpting', mediaType: 'photo', category: 'Beard & Shave', description: 'Master Scissor & Fade Sculpting with sharp razor edge detailing.', mediaUrl: '/images/gallery/new-gallery-2.webp', posterUrl: '', altText: 'Master Beard Sculpting and Fade at Fresh Salon Mangalore', r2Key: '', mimeType: 'image/webp', fileSize: 0, width: null, height: null, isFeatured: true, isPublished: true, sortOrder: 2 },
  { id: 'gal-photo-3', title: 'Modern Texture & Fade', mediaType: 'photo', category: 'Haircuts', description: 'Precision Taper & Back Profile crafted in our Hampankatta studio.', mediaUrl: '/images/gallery/new-gallery-3.webp', posterUrl: '', altText: 'Precision Taper and Back Profile haircut at Fresh Salon Mangalore', r2Key: '', mimeType: 'image/webp', fileSize: 0, width: null, height: null, isFeatured: true, isPublished: true, sortOrder: 3 },
  { id: 'gal-photo-4', title: 'Precision Hair Styling', mediaType: 'photo', category: 'Haircuts', description: 'Tailored scissor layering and blow-dry finish.', mediaUrl: '/images/gallery/gallery-1.webp', posterUrl: '', altText: 'Precision Hair Styling at Fresh Salon Mangalore', r2Key: '', mimeType: 'image/webp', fileSize: 0, width: null, height: null, isFeatured: false, isPublished: true, sortOrder: 4 },
  { id: 'gal-photo-5', title: 'Beard Sculpting & Trim', mediaType: 'photo', category: 'Beard & Shave', description: 'Clean beard contour and hot towel grooming experience.', mediaUrl: '/images/gallery/gallery-2.webp', posterUrl: '', altText: 'Beard Sculpting and Trim at Fresh Salon Mangalore', r2Key: '', mimeType: 'image/webp', fileSize: 0, width: null, height: null, isFeatured: false, isPublished: true, sortOrder: 5 },
  { id: 'gal-photo-6', title: 'Colour & Texture Treatment', mediaType: 'photo', category: 'Hair Treatments', description: 'Glossy hair colour and restorative keratin texture finish.', mediaUrl: '/images/gallery/gallery-3.webp', posterUrl: '', altText: 'Hair Colour and Texture Treatment at Fresh Salon Mangalore', r2Key: '', mimeType: 'image/webp', fileSize: 0, width: null, height: null, isFeatured: false, isPublished: true, sortOrder: 6 },
  { id: 'gal-reel-1', title: 'Signature Cut & Styling Reel', mediaType: 'video', category: 'Reels', description: 'Signature Salon Transformation Reel filmed at Fresh Salon, Hampankatta.', mediaUrl: '/videos/reels/featured-reel.mp4', posterUrl: '/images/gallery/new-gallery-1.webp', altText: 'Signature Cut and Styling Reel at Fresh Salon', r2Key: '', mimeType: 'video/mp4', fileSize: 0, width: null, height: null, isFeatured: true, isPublished: true, sortOrder: 7 },
  { id: 'gal-reel-2', title: 'Fade & Hair Sculpting Transformation', mediaType: 'video', category: 'Reels', description: 'Precision fade and textured crop transformation.', mediaUrl: '/videos/reels/salon-reel-1.mp4', posterUrl: '/images/gallery/new-gallery-2.webp', altText: 'Fade and Hair Sculpting Transformation Reel', r2Key: '', mimeType: 'video/mp4', fileSize: 0, width: null, height: null, isFeatured: false, isPublished: true, sortOrder: 8 },
  { id: 'gal-reel-3', title: 'Precision Styling & Hair Cut Reel', mediaType: 'video', category: 'Reels', description: 'Clean scissor work and styling session.', mediaUrl: '/videos/reels/salon-reel-2.mp4', posterUrl: '/images/gallery/new-gallery-3.webp', altText: 'Precision Styling and Hair Cut Reel', r2Key: '', mimeType: 'video/mp4', fileSize: 0, width: null, height: null, isFeatured: false, isPublished: true, sortOrder: 9 },
  { id: 'gal-reel-4', title: 'Master Beard Grooming Reel', mediaType: 'video', category: 'Reels', description: 'Hot towel shave and razor line-up showcase.', mediaUrl: '/videos/reels/salon-reel-3.mp4', posterUrl: '/images/gallery/gallery-2.webp', altText: 'Master Beard Grooming Reel', r2Key: '', mimeType: 'video/mp4', fileSize: 0, width: null, height: null, isFeatured: false, isPublished: true, sortOrder: 10 },
  { id: 'gal-reel-5', title: 'Salon Ambience & Client Experience', mediaType: 'video', category: 'Reels', description: 'Inside Fresh Unisex Saloon on Balmatta Road, Mangalore.', mediaUrl: '/videos/reels/salon-reel-4.mp4', posterUrl: '/images/hero/salon-placeholder.webp', altText: 'Fresh Salon Ambience and Client Experience Reel', r2Key: '', mimeType: 'video/mp4', fileSize: 0, width: null, height: null, isFeatured: false, isPublished: true, sortOrder: 11 },
  { id: 'gal-reel-6', title: 'Fresh Saloon Master Groomers', mediaType: 'video', category: 'Reels', description: 'Behind the chair with our grooming specialists in Mangalore.', mediaUrl: '/videos/reels/salon-reel-5.mp4', posterUrl: '/images/gallery/gallery-1.webp', altText: 'Fresh Salon Master Groomers Reel', r2Key: '', mimeType: 'video/mp4', fileSize: 0, width: null, height: null, isFeatured: false, isPublished: true, sortOrder: 12 },
];
