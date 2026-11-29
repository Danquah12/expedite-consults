export type Lang = "en" | "fr";

export type CardOccasionId =
  | "thanksgiving"
  | "christmas"
  | "new-year"
  | "valentine"
  | "mothers-day"
  | "fathers-day"
  | "easter"
  | "birthday"
  | "wedding"
  | "anniversary"
  | "housewarming"
  | "new-baby";

export interface OccasionItem {
  id: CardOccasionId;
  nameEn: string;
  nameFr: string;
  icon: string;
  accent: string;
}

export interface CardMessagePreset {
  labelEn: string;
  labelFr: string;
  lang: Lang;
  text: string;
}

export interface GreetingCard {
  id: string;
  titleEn: string;
  titleFr: string;
  occasion: CardOccasionId;
  occasionEn: string;
  occasionFr: string;
  price: number;
  popular: boolean;
  artworkKey: CardOccasionId;
  taglineEn: string;
  taglineFr: string;
  descriptionEn: string;
  descriptionFr: string;
  defaultMessageEn: string;
  defaultMessageFr: string;
  presets: CardMessagePreset[];
}

export type OpeningStyleKey = "envelope" | "estate-door" | "curtain";

export interface InvitationTemplate {
  id: string;
  name: string;
  nameFr: string;
  occasion: string;
  badge?: "PREMIUM";
  price: number;
  opensWith: "Sealed envelope" | "Estate doors" | "Velvet curtain";
  opensWithFr: string;
  opensWithKey: OpeningStyleKey;
  opensHint: string;
  accentBg: string;
  accentPrimary: string;
  accentGold: string;
  featured: boolean;
  defaultContent: {
    invitationHeader: string;
    host1Name: string;
    host2Name: string;
    eventSubtitle: string;
    headline: string;
    eventDate: string;
    eventTime: string;
    scheduleLine: string;
    dressCode: string;
    registryNote: string;
    venueName: string;
    venueAddress: string;
    storyQuote: string;
  };
}

export type OrderStatus =
  | "Placed"
  | "Calligraphed"
  | "Wax Sealed"
  | "Dispatched"
  | "Delivered";

export interface TrackingEvent {
  status: OrderStatus;
  title: string;
  location: string;
  timestamp: string;
  completed: boolean;
}

export type DeliveryMode = "physical" | "digital" | "both";

export type EmailProvider = "ethereal" | "smtp" | "resend" | "sendgrid";

export interface EmailRecipient {
  name?: string;
  email: string;
}

export interface EmailConfig {
  provider: EmailProvider;
  fromName: string;
  fromEmail: string;
  replyTo: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass: string;
  resendApiKey: string;
  sendgridApiKey: string;
  publicBaseUrl: string;
}

export interface EmailDeliveryLog {
  id: string;
  campaignId: string;
  recipientEmail: string;
  recipientName?: string;
  subject: string;
  kind: "card" | "invitation" | "test";
  cardId?: string;
  invitationSlug?: string;
  provider: EmailProvider;
  status: "SENT" | "SANDBOX_SENT" | "FAILED";
  messageId?: string;
  previewUrl?: string;
  error?: string;
  sentAt: string;
}

export interface EmailCampaign {
  id: string;
  kind: "card" | "invitation";
  title: string;
  subject: string;
  senderName: string;
  message: string;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  provider: EmailProvider;
  createdAt: string;
}

export interface CardOrder {
  id: string;
  cardId: string;
  cardTitle: string;
  cardTitleFr: string;
  recipientName: string;
  recipientPhone: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  senderName: string;
  message: string;
  messageLang: Lang;
  envelopeColor: "Cotton Ivory" | "Midnight Navy" | "Sage Eucalyptus" | "Blush Linen";
  paperStock: "350gsm Cotton" | "Handmade Stock";
  deliveryMode?: DeliveryMode;
  recipientEmails?: EmailRecipient[];
  emailCampaignId?: string;
  amount: number;
  status: OrderStatus;
  createdAt: string;
  estimatedDelivery: string;
  trackingEvents: TrackingEvent[];
}

export type EntreePreference =
  | "Filet Mignon"
  | "Pan-Seared Salmon"
  | "Wild Mushroom Risotto"
  | "Chef's Seasonal";

export interface InvitationRsvp {
  id: string;
  guestName: string;
  phone: string;
  guestsCount: number;
  attending: "yes" | "maybe" | "no";
  entreePreference?: EntreePreference;
  note: string;
  createdAt: string;
}

export interface DigitalInvitation {
  slug: string;
  templateId: string;
  occasion: string;
  invitationHeader: string;
  host1Name: string;
  host2Name: string;
  eventSubtitle: string;
  headline: string;
  eventDate: string;
  eventTime: string;
  scheduleLine: string;
  dressCode: string;
  registryNote: string;
  venueName: string;
  venueAddress: string;
  storyQuote: string;
  language: Lang;
  rsvps: InvitationRsvp[];
  createdAt: string;
}

export type SocialChannel =
  | "connectln"
  | "whatsapp"
  | "facebook"
  | "instagram"
  | "x";

export interface SocialChannelConfig {
  connectlnBaseUrl: string;
  connectlnAutoPost: boolean;
  whatsappPhoneId?: string;
  whatsappAccessToken?: string;
  whatsappDefaultPrefix?: string;
  facebookPageId?: string;
  facebookPageToken?: string;
  instagramAccountId?: string;
  instagramAccessToken?: string;
  xBearerToken?: string;
  updatedAt?: string;
}

export interface SocialDispatchLog {
  id: string;
  channel: SocialChannel;
  status: "PUBLISHED" | "READY_LINK" | "FAILED";
  mode: "API_DIRECT" | "DEEP_LINK" | "CAPTION_EXPORT";
  title: string;
  shareUrl?: string;
  targetUrl?: string;
  externalId?: string;
  caption?: string;
  error?: string;
  createdAt: string;
}

export interface SharedCardSnapshot {
  id: string;
  cardId?: string;
  artworkKey?: CardOccasionId;
  title: string;
  occasion?: string;
  message: string;
  senderName: string;
  envelopeColor: string;
  paperStock?: string;
  imageUrl?: string;
  createdAt: string;
}

export interface KeepsakeStoreData {
  orders: CardOrder[];
  invitations: DigitalInvitation[];
  emailConfig?: EmailConfig;
  emailCampaigns?: EmailCampaign[];
  emailLogs?: EmailDeliveryLog[];
  socialConfig?: SocialChannelConfig;
  socialLogs?: SocialDispatchLog[];
  sharedCards?: SharedCardSnapshot[];
}
