export type AdminRole = 'admin' | 'staff';

export type AdminPermission =
  | 'manage_services'
  | 'manage_gallery'
  | 'manage_offers'
  | 'manage_bookings'
  | 'manage_settings'
  | 'manage_seo'
  | 'manage_gbp'
  | 'manage_users'
  | 'manage_backups';

export interface SpecialHourEntry {
  date: string;
  label: string;
  hours: string;
  closed?: boolean;
}

export interface TeamMemberEntry {
  name: string;
  role: string;
  bio?: string;
  imageUrl?: string;
}

export interface ReviewItemEntry {
  author: string;
  tag: string;
  rating: number;
  text: string;
}

export interface ReviewsSummary {
  rating: number;
  reviewCountLabel: string;
  items: ReviewItemEntry[];
}

export interface SiteSettings {
  id: string;
  brandName: string;
  subBrandName: string;
  tagline: string;
  headline: string;
  subheadline: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  addressLine: string;
  landmark: string;
  locality: string;
  region: string;
  postalCode: string;
  country: string;
  latitude: number;
  longitude: number;
  mapsEmbedUrl: string;
  mapsPlaceUrl: string;
  googleReviewUrl: string;
  instagramHandle: string;
  instagramUrl: string;
  openingTime: string;
  closingTime: string;
  hoursDisplay: string;
  specialHours: SpecialHourEntry[];
  aboutEyebrow: string;
  aboutHeading: string;
  aboutSummary: string;
  experienceStat: string;
  milestoneStat: string;
  teamStat: string;
  teamMembers: TeamMemberEntry[];
  reviewsSummary: ReviewsSummary;
  heroVideoUrl: string;
  heroDesktopImage: string;
  heroMobileImage: string;
  heroPlaceholderImage: string;
  logoUrl: string;
  ogImageUrl: string;
  bookingTimeSlots: string[];
  contentVersion: number;
  updatedAt: string;
}

export interface SeoPageRecord {
  routePath: string;
  title: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  canonicalPath: string;
  noindex: boolean;
  updatedAt: string;
}

export interface ServiceCategoryRecord {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  badge: string;
  sortOrder: number;
  isPublished: boolean;
  seoTitle: string;
  seoDescription: string;
  introText: string;
  suitableFor: string;
  expectationText: string;
  aftercareText: string;
  imageUrl: string;
}

export interface ServiceRecord {
  id: string;
  categoryId: string;
  slug: string;
  name: string;
  description: string;
  priceInr: number;
  originalPriceInr: number | null;
  priceDisplay: string;
  durationMinutes: number | null;
  isPopular: boolean;
  isFeatured: boolean;
  isPublished: boolean;
  sortOrder: number;
  imageUrl: string;
  features: string[];
}

export interface PackageRecord {
  id: string;
  slug: string;
  badge: string;
  name: string;
  description: string;
  priceInr: number;
  originalPriceInr: number | null;
  savingsText: string;
  durationMinutes: number | null;
  includes: string[];
  imageUrl: string;
  isPublished: boolean;
  sortOrder: number;
}

export interface OfferRecord {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  discountText: string;
  promoCode: string;
  originalPriceInr: number | null;
  offerPriceInr: number | null;
  startsAt: string | null;
  expiresAt: string | null;
  showHomepageBanner: boolean;
  isPublished: boolean;
  sortOrder: number;
}

export interface GalleryRecord {
  id: string;
  title: string;
  mediaType: 'photo' | 'video';
  category: string;
  description: string;
  mediaUrl: string;
  posterUrl: string;
  altText: string;
  r2Key: string;
  mimeType: string;
  fileSize: number;
  width: number | null;
  height: number | null;
  isFeatured: boolean;
  isPublished: boolean;
  sortOrder: number;
}

export interface BeforeAfterRecord {
  id: string;
  pairNumber: string;
  title: string;
  category: string;
  description: string;
  beforeUrl: string;
  afterUrl: string;
  beforeAlt: string;
  afterAlt: string;
  beforeR2Key: string;
  afterR2Key: string;
  isPublished: boolean;
  sortOrder: number;
}

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface BookingRecord {
  id: string;
  serviceId: string | null;
  serviceName: string;
  preferredDate: string;
  preferredTime: string;
  customerName: string;
  customerPhone: string;
  notes: string;
  source: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserRecord {
  email: string;
  displayName: string;
  role: AdminRole;
  permissions: AdminPermission[];
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminSession {
  email: string;
  role: AdminRole;
  permissions: AdminPermission[];
  csrfToken: string;
  expiresAt: string;
}

export interface RedirectRecord {
  id: string;
  sourcePath: string;
  targetUrl: string;
  statusCode: 301 | 302;
  isActive: boolean;
  hits: number;
  note: string;
  updatedAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  detailsJson: string;
  createdAt: string;
}

export interface GbpConnectionRecord {
  id: string;
  accountName: string;
  locationName: string;
  locationTitle: string;
  syncMode: 'website_only' | 'gbp_only' | 'both';
  connectionStatus: string;
  lastSyncAt: string | null;
  lastError: string;
  metadataJson: string;
}

export interface GbpSyncLogRecord {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  syncMode: string;
  status: string;
  requestSummary: string;
  responseSummary: string;
  errorMessage: string;
  actorEmail: string;
  createdAt: string;
}
