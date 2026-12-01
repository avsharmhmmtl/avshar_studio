export const BLUEPRINT_LIMITS = {
  brandName: { min: 1, max: 100 },
  fullName: { min: 1, max: 120 },
  roleTitle: { min: 1, max: 160 },
  location: { min: 1, max: 120 },
  availabilityText: { min: 1, max: 160 },
  heroHeadline: { min: 1, max: 300 },
  heroLead: { min: 1, max: 1000 },
  aboutText: { min: 1, max: 4000 },
  contactEmail: { min: 3, max: 160 },
  socialUrl: { max: 400 },
  fontFamily: { max: 60 },
  imageUrl: { max: 450000 },
  heroImageUrl: { max: 500000 },
  aboutImageUrl: { max: 400000 },
  metricValue: { min: 1, max: 50 },
  metricLabel: { min: 1, max: 120 },
  maxMetrics: 4,
  projectTitle: { min: 1, max: 120 },
  projectCategory: { min: 1, max: 60 },
  projectYear: { min: 4, max: 20 },
  projectClient: { min: 1, max: 100 },
  projectRole: { min: 1, max: 100 },
  projectSummary: { min: 1, max: 800 },
  projectDescription: { min: 1, max: 8000 },
  projectLiveUrl: { max: 500 },
  maxDeliverables: 8,
  deliverableMax: 100,
  serviceTitle: { min: 1, max: 100 },
  serviceDescription: { min: 1, max: 500 },
  serviceDeliverables: { min: 1, max: 200 },
  expPeriod: { min: 1, max: 40 },
  expRole: { min: 1, max: 100 },
  expCompany: { min: 1, max: 100 },
  expSummary: { min: 1, max: 400 },
  senderName: { min: 2, max: 80 },
  senderEmail: { min: 5, max: 120 },
  subject: { min: 2, max: 120 },
  messageBody: { min: 10, max: 2000 },
  galleryTitle: { max: 120 },
  businessCardTitle: { max: 120 },
} as const;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
export const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export interface PortfolioMetric {
  value: string;
  label: string;
  labelEn?: string;
}

export interface PortfolioSite {
  brandName: string;
  fullName: string;
  roleTitle: string;
  roleTitleEn?: string;
  location: string;
  locationEn?: string;
  availabilityText: string;
  availabilityTextEn?: string;
  heroHeadline: string;
  heroHeadlineEn?: string;
  heroLead: string;
  heroLeadEn?: string;
  heroImageUrl: string;
  aboutText: string;
  aboutTextEn?: string;
  aboutImageUrl?: string;
  contactEmail: string;
  socialGithub: string;
  socialLinkedin: string;
  socialInstagram: string;
  socialBehance: string;
  accentColor: string;
  bgColor: string;
  textColor: string;
  fontFamily: string;
  metrics: PortfolioMetric[];
  updatedAt?: unknown;
}

export interface ProjectItem {
  id: string;
  title: string;
  titleEn?: string;
  category: string;
  categoryEn?: string;
  year: string;
  client: string;
  role: string;
  roleEn?: string;
  summary: string;
  summaryEn?: string;
  description: string;
  descriptionEn?: string;
  imageUrl: string;
  liveUrl: string;
  deliverables: string[];
  deliverablesEn?: string[];
  featured: boolean;
  published: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServiceItem {
  id: string;
  title: string;
  titleEn?: string;
  description: string;
  descriptionEn?: string;
  deliverables: string;
  deliverablesEn?: string;
  sortOrder: number;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExperienceItem {
  id: string;
  period: string;
  periodEn?: string;
  role: string;
  roleEn?: string;
  company: string;
  summary: string;
  summaryEn?: string;
  sortOrder: number;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactMessageItem {
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt?: { seconds: number; nanoseconds: number } | Date | unknown;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  titleEn?: string;
  imageUrl: string;
  published: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BusinessCardItem {
  id: string;
  title: string;
  titleEn?: string;
  frontImageUrl: string;
  backImageUrl: string;
  published: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}
