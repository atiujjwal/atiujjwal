# Database schema

This is the complete Prisma schema for `packages/db/prisma/schema.prisma`, plus the SQL that Prisma cannot express (Row Level Security, pgvector index, constraints). It implements the Data model section of the Specification tab; requirement IDs in comments point back to it. Money is always integer paise; times are UTC `timestamptz`.

## 1. Generator, datasource, extensions

```prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["postgresqlExtensions"]
}

datasource db {
  provider   = "postgresql"
  url        = env("DATABASE_URL")   // pooled, restricted role app_user (DB-005)
  directUrl  = env("DIRECT_URL")     // direct, migration role
  extensions = [vector, citext, pg_trgm]
}
```

## 2. Enums

```prisma
enum StaffRole        { OWNER ADMIN DEVELOPER SUPPORT ACCOUNTS }
enum ClientRole       { CLIENT_OWNER CLIENT_ADMIN EDITOR FRONT_DESK VIEWER }
enum UserStatus       { INVITED ACTIVE DISABLED }
enum ClientStatus     { ACTIVE SUSPENDED EXITING ARCHIVED }
enum SiteStatus       { DRAFT PROVISIONING FAILED STAGING LIVE SUSPENDED ARCHIVED }
enum DomainStatus     { PENDING_DNS VERIFYING ACTIVE MISCONFIGURED REMOVED }
enum DomainKind       { STAGING CUSTOM ALIAS }
enum DeploymentStatus { QUEUED BUILDING READY ERROR CANCELED }
enum EntryKind        { SINGLETON COLLECTION FREE_PAGE }
enum EntryStatus      { DRAFT PUBLISHED SCHEDULED ARCHIVED }
enum EnquiryStatus    { NEW CONTACTED QUALIFIED WON LOST SPAM }
enum BookingStatus    { PENDING CONFIRMED CANCELLED COMPLETED NO_SHOW }
enum ConfirmationMode { INSTANT MANUAL }
enum SubscriberStatus { PENDING ACTIVE UNSUBSCRIBED BOUNCED }
enum CampaignStatus   { DRAFT SCHEDULED SENDING SENT CANCELLED }
enum Channel          { SMS WHATSAPP EMAIL }
enum MessageStatus    { QUEUED SENT DELIVERED READ FAILED SKIPPED }
enum AlertEvent       { ENQUIRY_CREATED BOOKING_CREATED BOOKING_CANCELLED BOOKING_REMINDER CHAT_LEAD CREDITS_LOW }
enum BillingCycle     { MONTHLY YEARLY }
enum SubscriptionStatus { ACTIVE DUE GRACE SUSPENDED CANCELLED }
enum InvoiceStatus    { DRAFT ISSUED PARTLY_PAID PAID OVERDUE CANCELLED }
enum InvoiceLineType  { SETUP SUBSCRIPTION ADDON CREDITS DOMAIN CHANGE_REQUEST SOURCE_LICENCE OTHER }
enum PaymentMode      { UPI BANK_TRANSFER CHEQUE CASH OTHER }
enum PaymentStatus    { RECORDED REVERSED }
enum LedgerType       { GRANT PURCHASE CONSUME REFUND ADJUST EXPIRE }
enum CreditBucket     { INCLUDED PURCHASED }
enum CreditFeature    { SMS WHATSAPP_UTILITY WHATSAPP_MARKETING AI_REPLY EMAIL_NEWSLETTER }
enum LicenceStatus    { TRIAL ACTIVE GRACE SUSPENDED CANCELLED }
enum TicketStatus     { OPEN WAITING_ON_CLIENT IN_PROGRESS RESOLVED CLOSED }
enum TicketPriority   { LOW NORMAL HIGH URGENT }
enum TicketCategory   { CONTENT_HELP BUG DOMAIN BILLING CHANGE_REQUEST OTHER }
enum ActorType        { STAFF CLIENT_USER SYSTEM PRODUCT VISITOR }
enum JobStatus        { QUEUED RUNNING SUCCEEDED FAILED DEAD }
```

## 3. Identity and access

```prisma
model StaffUser {
  id            String     @id @default(uuid(7)) @db.Uuid
  name          String
  email         String     @unique @db.Citext
  passwordHash  String?                          // null until invitation accepted
  mfaSecretEnc  String?                          // AES-256-GCM (DB-006)
  mfaEnabled    Boolean    @default(false)
  recoveryCodes String[]                         // hashed
  role          StaffRole
  status        UserStatus @default(INVITED)
  accessEndsAt  DateTime?                        // RBAC-006 scoped developers
  lastLoginAt   DateTime?
  createdAt     DateTime   @default(now())
  updatedAt     DateTime   @updatedAt
  deletedAt     DateTime?
  siteScopes    StaffSiteScope[]
  sessions      Session[]  @relation("StaffSessions")
  @@map("staff_users")
}

/// RBAC-006: when a DEVELOPER has any rows here, they are limited to these sites
model StaffSiteScope {
  staffId String    @db.Uuid
  siteId  String    @db.Uuid
  staff   StaffUser @relation(fields: [staffId], references: [id], onDelete: Cascade)
  site    Site      @relation(fields: [siteId], references: [id], onDelete: Cascade)
  @@id([staffId, siteId])
  @@map("staff_site_scopes")
}

model ClientUser {
  id            String     @id @default(uuid(7)) @db.Uuid
  clientId      String     @db.Uuid
  name          String
  email         String     @unique @db.Citext   // one login per email across the Platform
  phone         String?    /// @pii E.164
  passwordHash  String?
  mfaSecretEnc  String?
  mfaEnabled    Boolean    @default(false)
  recoveryCodes String[]
  status        UserStatus @default(INVITED)
  lastLoginAt   DateTime?
  createdAt     DateTime   @default(now())
  updatedAt     DateTime   @updatedAt
  deletedAt     DateTime?
  client        Client     @relation(fields: [clientId], references: [id])
  memberships   SiteMembership[]
  sessions      Session[]  @relation("ClientSessions")
  @@index([clientId])
  @@map("client_users")
}

model SiteMembership {
  userId    String     @db.Uuid
  siteId    String     @db.Uuid
  role      ClientRole
  createdAt DateTime   @default(now())
  user      ClientUser @relation(fields: [userId], references: [id], onDelete: Cascade)
  site      Site       @relation(fields: [siteId], references: [id], onDelete: Cascade)
  @@id([userId, siteId])
  @@index([siteId])
  @@map("site_memberships")
}

/// Roles as data (RBAC-005). Seeded from the matrices in the Specification tab.
model RolePermission {
  role       String          // StaffRole or ClientRole value
  permission String          // e.g. "content.publish"
  @@id([role, permission])
  @@map("role_permissions")
}

model Session {
  id            String      @id @default(uuid(7)) @db.Uuid
  tokenHash     String      @unique
  staffId       String?     @db.Uuid
  clientUserId  String?     @db.Uuid
  impersonatingClientId String? @db.Uuid    // RBAC-004 View as client
  impersonationEndsAt   DateTime?
  ip            String?
  userAgent     String?
  mfaPassedAt   DateTime?
  lastSeenAt    DateTime    @default(now())
  expiresAt     DateTime
  revokedAt     DateTime?
  createdAt     DateTime    @default(now())
  staff         StaffUser?  @relation("StaffSessions", fields: [staffId], references: [id])
  clientUser    ClientUser? @relation("ClientSessions", fields: [clientUserId], references: [id])
  @@index([staffId])
  @@index([clientUserId])
  @@map("sessions")
}

model AuthToken {
  id           String    @id @default(uuid(7)) @db.Uuid
  purpose      String    // INVITE | PASSWORD_RESET | EMAIL_CHANGE
  tokenHash    String    @unique
  email        String    @db.Citext
  staffId      String?   @db.Uuid
  clientUserId String?   @db.Uuid
  payload      Json?     // e.g. role + siteIds for an invite
  expiresAt    DateTime
  usedAt       DateTime?
  createdAt    DateTime  @default(now())
  @@index([email])
  @@map("auth_tokens")
}

model LoginAttempt {
  id        BigInt   @id @default(autoincrement())
  email     String   @db.Citext
  ipHash    String
  success   Boolean
  createdAt DateTime @default(now())
  @@index([email, createdAt])
  @@index([ipHash, createdAt])
  @@map("login_attempts")
}
```

## 4. Clients, sites, domains, deployments

```prisma
model Client {
  id                     String       @id @default(uuid(7)) @db.Uuid
  publicId               String       @unique   // cli_XXXXXXXX
  legalName              String
  brandName              String
  gstin                  String?
  addressLine1           String
  addressLine2           String?
  city                   String
  stateCode              String                 // GST state code, e.g. "09" for UP
  pincode                String
  status                 ClientStatus @default(ACTIVE)
  exitContentExport      Boolean      @default(true)   // EXT-001
  exitSourceLicencePaise BigInt?                       // null = not offered
  graceDaysOverride      Int?
  billingHoldUntil       DateTime?                     // SUB-003 hold
  billingHoldReason      String?
  notes                  String?
  createdAt              DateTime     @default(now())
  updatedAt              DateTime     @updatedAt
  deletedAt              DateTime?
  contacts               Contact[]
  users                  ClientUser[]
  sites                  Site[]
  subscriptions          Subscription[]
  invoices               Invoice[]
  payments               Payment[]
  wallet                 CreditWallet?
  licences               ProductLicence[]
  tickets                SupportTicket[]
  @@index([status])
  @@map("clients")
}

model Contact {
  id        String   @id @default(uuid(7)) @db.Uuid
  clientId  String   @db.Uuid
  name      String
  kind      String   // PRIMARY | BILLING | TECHNICAL
  email     String?  @db.Citext /// @pii
  phone     String?  /// @pii
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  client    Client   @relation(fields: [clientId], references: [id], onDelete: Cascade)
  @@index([clientId])
  @@map("contacts")
}

model Site {
  id                   String     @id @default(uuid(7)) @db.Uuid
  publicId             String     @unique   // site_XXXXXXXX
  clientId             String     @db.Uuid
  slug                 String     @unique   // ^[a-z0-9](-?[a-z0-9])*$, 3-40 chars
  name                 String
  presetKey            String
  status               SiteStatus @default(DRAFT)
  timezone             String     @default("Asia/Kolkata")
  locale               String     @default("en-IN")
  vercelProjectId      String?    @unique
  apiKeyHash           String               // SITE_API_KEY, SHA-256
  apiKeyPrefix         String               // first 8 chars, for display
  publicKey            String     @unique   // SITE_PUBLIC_KEY, not secret
  revalidateSecretEnc  String
  previousApiKeyHash   String?              // SEC-012 24h overlap
  previousKeyExpiresAt DateTime?
  storageUsedBytes     BigInt     @default(0)
  launchChecklist      Json       @default("{}")
  footerCredit         Boolean    @default(true)
  liveAt               DateTime?
  suspendedAt          DateTime?
  archivedAt           DateTime?
  createdAt            DateTime   @default(now())
  updatedAt            DateTime   @updatedAt
  deletedAt            DateTime?
  client               Client     @relation(fields: [clientId], references: [id])
  memberships          SiteMembership[]
  staffScopes          StaffSiteScope[]
  domains              Domain[]
  deployments          Deployment[]
  provisionSteps       ProvisionStep[]
  schemas              ContentSchema[]
  entries              ContentEntry[]
  menus                Menu[]
  media                Media[]
  redirects            Redirect[]
  forms                Form[]
  enquiries            Enquiry[]
  bookingServices      BookingService[]
  bookings             Booking[]
  subscribers          Subscriber[]
  campaigns            Campaign[]
  chatbot              ChatbotConfig?
  knowledgeChunks      KnowledgeChunk[]
  conversations        ChatConversation[]
  alertRules           AlertRule[]
  templates            MessageTemplate[]
  messageLogs          MessageLog[]
  settings             SiteSettings?
  @@index([clientId])
  @@index([status])
  @@map("sites")
}

model ProvisionStep {
  id         String    @id @default(uuid(7)) @db.Uuid
  siteId     String    @db.Uuid
  step       String    // RECORDS | SEED | KEYS | SCAFFOLD_PR | VERCEL_PROJECT | ENV | DOMAINS | DEPLOY | DNS
  status     JobStatus @default(QUEUED)
  attempts   Int       @default(0)
  output     Json?
  lastError  String?
  startedAt  DateTime?
  finishedAt DateTime?
  site       Site      @relation(fields: [siteId], references: [id], onDelete: Cascade)
  @@unique([siteId, step])
  @@map("provision_steps")
}

model Domain {
  id              String       @id @default(uuid(7)) @db.Uuid
  siteId          String       @db.Uuid
  hostname        String       @unique @db.Citext   // DOM-002
  kind            DomainKind
  isPrimary       Boolean      @default(false)
  redirectTo      String?      // www/apex/alias redirect target
  status          DomainStatus @default(PENDING_DNS)
  requiredRecords Json?        // from Vercel config API
  lastCheckAt     DateTime?
  lastCheckResult Json?
  mxSnapshot      Json?        // DOM-001
  verifiedAt      DateTime?
  isResold        Boolean      @default(false)
  registrar       String?
  registrantName  String?
  purchasedAt     DateTime?
  expiresAt       DateTime?
  costPaise       BigInt?
  pricePaise      BigInt?
  autoRenew       Boolean      @default(false)
  removedAt       DateTime?
  createdAt       DateTime     @default(now())
  updatedAt       DateTime     @updatedAt
  site            Site         @relation(fields: [siteId], references: [id])
  @@index([siteId])
  @@index([status])
  @@index([expiresAt])
  @@map("domains")
}

model Deployment {
  id                 String           @id @default(uuid(7)) @db.Uuid
  siteId             String           @db.Uuid
  vercelDeploymentId String           @unique
  commitSha          String?
  commitMessage      String?
  url                String?
  status             DeploymentStatus
  isProduction       Boolean          @default(true)
  isCanary           Boolean          @default(false)
  triggeredBy        String?          // staff id, "ci", "hub-redeploy"
  errorMessage       String?
  startedAt          DateTime         @default(now())
  finishedAt         DateTime?
  site               Site             @relation(fields: [siteId], references: [id])
  @@index([siteId, startedAt(sort: Desc)])
  @@map("deployments")
}

model SiteSettings {
  siteId      String    @id @db.Uuid
  draft       Json      // same shape as published; edited in Dashboard
  published   Json      // business name, contact, hours, socials, logo, favicon, announcement, analytics IDs
  publishedAt DateTime?
  updatedAt   DateTime  @updatedAt
  site        Site      @relation(fields: [siteId], references: [id], onDelete: Cascade)
  @@map("site_settings")
}
```

## 5. Content

```prisma
model ContentSchema {
  id          String    @id @default(uuid(7)) @db.Uuid
  siteId      String    @db.Uuid
  version     Int
  definition  Json      // see the Content schema format (CMS-006)
  isPublished Boolean   @default(false)
  publishedAt DateTime?
  publishedBy String?   @db.Uuid
  createdAt   DateTime  @default(now())
  site        Site      @relation(fields: [siteId], references: [id], onDelete: Cascade)
  @@unique([siteId, version])
  @@map("content_schemas")
}

model ContentEntry {
  id          String      @id @default(uuid(7)) @db.Uuid
  siteId      String      @db.Uuid
  typeKey     String      // "home", "projects", "free-page"
  kind        EntryKind
  slug        String      // singletons use their typeKey as slug
  locale      String      @default("en-IN")
  status      EntryStatus @default(DRAFT)
  data        Json?       // published version; null until first publish
  draftData   Json        // working copy
  seo         Json?       // { title, description, imageId, noIndex, canonical }
  draftSeo    Json?
  sortOrder   Int         @default(0)
  isFeatured  Boolean     @default(false)
  publishAt   DateTime?   // scheduled
  publishedAt DateTime?
  lockedById  String?     @db.Uuid   // CMS-008
  lockedAt    DateTime?
  createdById String?     @db.Uuid
  updatedById String?     @db.Uuid
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
  deletedAt   DateTime?
  site        Site        @relation(fields: [siteId], references: [id], onDelete: Cascade)
  versions    ContentVersion[]
  @@unique([siteId, typeKey, slug, locale])   // DB-011
  @@index([siteId, typeKey, status, sortOrder])
  @@map("content_entries")
}

model ContentVersion {
  id            String       @id @default(uuid(7)) @db.Uuid
  entryId       String       @db.Uuid
  siteId        String       @db.Uuid
  version       Int
  data          Json
  seo           Json?
  publishedById String?      @db.Uuid
  createdAt     DateTime     @default(now())
  entry         ContentEntry @relation(fields: [entryId], references: [id], onDelete: Cascade)
  @@unique([entryId, version])
  @@map("content_versions")
}

model Menu {
  id          String    @id @default(uuid(7)) @db.Uuid
  siteId      String    @db.Uuid
  key         String    // "header", "footer"
  items       Json      // [{ id, label, link: { type, entryId?, url?, newTab }, children: [...] }]
  draftItems  Json
  publishedAt DateTime?
  updatedAt   DateTime  @updatedAt
  site        Site      @relation(fields: [siteId], references: [id], onDelete: Cascade)
  @@unique([siteId, key])
  @@map("menus")
}

model Media {
  id           String    @id @default(uuid(7)) @db.Uuid
  siteId       String    @db.Uuid
  path         String    @unique   // sites/<siteId>/media/<yyyy>/<mm>/<uuid>.<ext>
  originalPath String?
  isPrivate    Boolean   @default(false)
  fileName     String
  mime         String
  sizeBytes    BigInt
  width        Int?
  height       Int?
  blurDataUrl  String?
  alt          String?
  focalX       Float?    // 0..1 (UX-D04)
  focalY       Float?
  folder       String?
  tags         String[]
  uploadedById String?   @db.Uuid
  createdAt    DateTime  @default(now())
  deletedAt    DateTime?
  site         Site      @relation(fields: [siteId], references: [id], onDelete: Cascade)
  @@index([siteId, createdAt(sort: Desc)])
  @@map("media")
}

/// Which entries use which media (MED-005 "where used"). Rebuilt on every save.
model MediaUsage {
  mediaId String @db.Uuid
  entryId String @db.Uuid
  siteId  String @db.Uuid
  @@id([mediaId, entryId])
  @@index([siteId])
  @@map("media_usages")
}

model Redirect {
  id        String   @id @default(uuid(7)) @db.Uuid
  siteId    String   @db.Uuid
  fromPath  String
  toPath    String
  code      Int      @default(301)
  hits      Int      @default(0)
  createdAt DateTime @default(now())
  site      Site     @relation(fields: [siteId], references: [id], onDelete: Cascade)
  @@unique([siteId, fromPath])
  @@map("redirects")
}
```

## 6. Engagement: forms, bookings, newsletter, chatbot, messaging

```prisma
model Form {
  id          String   @id @default(uuid(7)) @db.Uuid
  siteId      String   @db.Uuid
  key         String
  name        String
  fields      Json     // [{ key, label, type, required, options?, maxLength? }]
  consentText String
  recipients  Json     // { emails: [], smsUserIds: [], whatsappUserIds: [] }
  autoReply   Json?    // { channel, templateId }
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  site        Site     @relation(fields: [siteId], references: [id], onDelete: Cascade)
  enquiries   Enquiry[]
  @@unique([siteId, key])
  @@map("forms")
}

model Enquiry {
  id             String        @id @default(uuid(7)) @db.Uuid
  siteId         String        @db.Uuid
  formId         String?       @db.Uuid
  source         String        // FORM | CHATBOT | MANUAL
  name           String?       /// @pii
  email          String?       @db.Citext /// @pii
  phone          String?       /// @pii
  data           Json          /// @pii all submitted fields
  status         EnquiryStatus @default(NEW)
  assigneeId     String?       @db.Uuid
  followUpAt     DateTime?
  pageUrl        String?
  referrer       String?
  utm            Json?
  device         String?
  ipHash         String?
  consentText    String
  consentAt      DateTime
  idempotencyKey String?
  createdAt      DateTime      @default(now())
  updatedAt      DateTime      @updatedAt
  deletedAt      DateTime?
  site           Site          @relation(fields: [siteId], references: [id], onDelete: Cascade)
  form           Form?         @relation(fields: [formId], references: [id])
  notes          EnquiryNote[]
  @@unique([siteId, idempotencyKey])
  @@index([siteId, status, createdAt(sort: Desc)])
  @@index([siteId, phone])
  @@index([siteId, email])
  @@map("enquiries")
}

model EnquiryNote {
  id        String   @id @default(uuid(7)) @db.Uuid
  enquiryId String   @db.Uuid
  siteId    String   @db.Uuid
  authorId  String   @db.Uuid
  body      String
  createdAt DateTime @default(now())
  enquiry   Enquiry  @relation(fields: [enquiryId], references: [id], onDelete: Cascade)
  @@map("enquiry_notes")
}

model BookingService {
  id              String           @id @default(uuid(7)) @db.Uuid
  siteId          String           @db.Uuid
  key             String
  name            String
  description     String?
  durationMin     Int
  bufferMin       Int              @default(0)
  capacityPerSlot Int              @default(1)
  pricePaise      BigInt?          // display only (BKG-001)
  location        String?
  isOnline        Boolean          @default(false)
  resourceName    String?          // e.g. doctor name
  confirmation    ConfirmationMode @default(INSTANT)
  minNoticeMin    Int              @default(120)
  windowDays      Int              @default(60)
  formFields      Json             @default("[]")
  isActive        Boolean          @default(true)
  createdAt       DateTime         @default(now())
  updatedAt       DateTime         @updatedAt
  site            Site             @relation(fields: [siteId], references: [id], onDelete: Cascade)
  availability    Availability[]
  blackouts       BlackoutDate[]
  bookings        Booking[]
  @@unique([siteId, key])
  @@map("booking_services")
}

model Availability {
  id        String         @id @default(uuid(7)) @db.Uuid
  serviceId String         @db.Uuid
  siteId    String         @db.Uuid
  weekday   Int            // 0 = Sunday ... 6 = Saturday
  startTime String         // "09:30" local time
  endTime   String         // "13:00" local time
  service   BookingService @relation(fields: [serviceId], references: [id], onDelete: Cascade)
  @@index([serviceId, weekday])
  @@map("availability")
}

model BlackoutDate {
  id        String          @id @default(uuid(7)) @db.Uuid
  serviceId String?         @db.Uuid   // null = whole site
  siteId    String          @db.Uuid
  date      DateTime        @db.Date
  reason    String?
  service   BookingService? @relation(fields: [serviceId], references: [id], onDelete: Cascade)
  @@index([siteId, date])
  @@map("blackout_dates")
}

model Booking {
  id              String         @id @default(uuid(7)) @db.Uuid
  publicRef       String         @unique   // BK-7F3K2 shown to visitor
  siteId          String         @db.Uuid
  serviceId       String         @db.Uuid
  slotStart       DateTime
  slotEnd         DateTime
  status          BookingStatus
  name            String         /// @pii
  phone           String         /// @pii
  email           String?        @db.Citext /// @pii
  data            Json           /// @pii extra fields
  manageTokenHash String         @unique
  source          String         // WEBSITE | MANUAL
  consentText     String
  consentAt       DateTime
  reminder24At    DateTime?
  reminder2At     DateTime?
  cancelledReason String?
  singleCapacity  Boolean        @default(false)   // BKG-003, copied from service
  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt
  site            Site           @relation(fields: [siteId], references: [id], onDelete: Cascade)
  service         BookingService @relation(fields: [serviceId], references: [id])
  @@index([siteId, slotStart])
  @@index([serviceId, slotStart])
  @@map("bookings")
}

model Subscriber {
  id               String           @id @default(uuid(7)) @db.Uuid
  siteId           String           @db.Uuid
  email            String           @db.Citext /// @pii
  name             String?          /// @pii
  status           SubscriberStatus @default(PENDING)
  source           String           // WEBSITE | IMPORT | MANUAL
  confirmTokenHash String?
  consentText      String
  consentAt        DateTime
  confirmedAt      DateTime?
  unsubscribedAt   DateTime?
  createdAt        DateTime         @default(now())
  site             Site             @relation(fields: [siteId], references: [id], onDelete: Cascade)
  @@unique([siteId, email])
  @@map("subscribers")
}

model Campaign {
  id          String         @id @default(uuid(7)) @db.Uuid
  siteId      String         @db.Uuid
  subject     String
  previewText String?
  bodyJson    Json           // TipTap document
  bodyHtml    String
  postEntryId String?        @db.Uuid
  status      CampaignStatus @default(DRAFT)
  scheduledAt DateTime?
  sentAt      DateTime?
  stats       Json           @default("{}")   // { recipients, delivered, opened, clicked, unsubscribed, failed }
  createdById String         @db.Uuid
  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt
  site        Site           @relation(fields: [siteId], references: [id], onDelete: Cascade)
  sends       CampaignSend[]
  @@map("campaigns")
}

model CampaignSend {
  id                String        @id @default(uuid(7)) @db.Uuid
  campaignId        String        @db.Uuid
  subscriberId      String        @db.Uuid
  status            MessageStatus @default(QUEUED)
  providerMessageId String?
  openedAt          DateTime?
  clickedAt         DateTime?
  campaign          Campaign      @relation(fields: [campaignId], references: [id], onDelete: Cascade)
  @@unique([campaignId, subscriberId])
  @@map("campaign_sends")
}

model ChatbotConfig {
  siteId          String   @id @db.Uuid
  isEnabled       Boolean  @default(false)
  botName         String   @default("Assistant")
  greeting        String
  tone            String   @default("friendly-professional")
  languages       String[] @default(["en", "hi", "hinglish"])
  suggestions     String[]
  extraQa         Json     @default("[]")   // [{ q, a }]
  handoffMessage  String?
  whatsappHandoff String?
  updatedAt       DateTime @updatedAt
  site            Site     @relation(fields: [siteId], references: [id], onDelete: Cascade)
  @@map("chatbot_configs")
}

model KnowledgeChunk {
  id          String   @id @default(uuid(7)) @db.Uuid
  siteId      String   @db.Uuid
  sourceType  String   // ENTRY | SETTINGS | QA | PDF
  sourceId    String
  text        String
  tokenCount  Int
  embedding   Unsupported("vector(1536)")?
  contentHash String   // skip re-embedding unchanged text
  updatedAt   DateTime @updatedAt
  site        Site     @relation(fields: [siteId], references: [id], onDelete: Cascade)
  @@index([siteId, sourceType, sourceId])
  @@map("knowledge_chunks")
}

model ChatConversation {
  id            String   @id @default(uuid(7)) @db.Uuid
  siteId        String   @db.Uuid
  visitorId     String   // random id stored in the visitor's browser
  ipHash        String?
  replyCount    Int      @default(0)
  creditsUsed   Int      @default(0)
  enquiryId     String?  @db.Uuid
  pageUrl       String?
  startedAt     DateTime @default(now())
  lastMessageAt DateTime @default(now())
  site          Site     @relation(fields: [siteId], references: [id], onDelete: Cascade)
  messages      ChatMessage[]
  @@index([siteId, startedAt(sort: Desc)])
  @@map("chat_conversations")
}

model ChatMessage {
  id             String           @id @default(uuid(7)) @db.Uuid
  conversationId String           @db.Uuid
  siteId         String           @db.Uuid
  role           String           // VISITOR | BOT | SYSTEM
  text           String           /// @pii may contain personal data
  sourceChunkIds String[]
  tokensIn       Int?
  tokensOut      Int?
  createdAt      DateTime         @default(now())
  conversation   ChatConversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  @@index([conversationId, createdAt])
  @@map("chat_messages")
}

model AlertRule {
  id         String     @id @default(uuid(7)) @db.Uuid
  siteId     String     @db.Uuid
  event      AlertEvent
  channel    Channel
  recipients Json       // { userIds: [], phones: [], emails: [], toVisitor: boolean }
  templateId String?    @db.Uuid
  isActive   Boolean    @default(true)
  site       Site       @relation(fields: [siteId], references: [id], onDelete: Cascade)
  @@index([siteId, event])
  @@map("alert_rules")
}

model MessageTemplate {
  id             String   @id @default(uuid(7)) @db.Uuid
  siteId         String?  @db.Uuid   // null = platform default template
  key            String
  channel        Channel
  body           String   // with {{variables}}
  subject        String?  // email only
  dltTemplateId  String?  // MSG-002
  senderId       String?
  waTemplateName String?
  waLanguage     String?
  isMarketing    Boolean  @default(false)
  site           Site?    @relation(fields: [siteId], references: [id], onDelete: Cascade)
  @@unique([siteId, key, channel])
  @@map("message_templates")
}

model MessageLog {
  id                String        @id @default(uuid(7)) @db.Uuid
  siteId            String?       @db.Uuid   // null for Hub-level emails
  clientId          String?       @db.Uuid
  channel           Channel
  driver            String        // mock | zeptomail | msg91 ...
  recipient         String        /// @pii
  templateKey       String?
  payload           Json
  status            MessageStatus @default(QUEUED)
  providerMessageId String?
  creditsUsed       Int           @default(0)
  error             String?
  relatedType       String?       // ENQUIRY | BOOKING | INVOICE ...
  relatedId         String?
  createdAt         DateTime      @default(now())
  deliveredAt       DateTime?
  site              Site?         @relation(fields: [siteId], references: [id], onDelete: Cascade)
  @@index([siteId, createdAt(sort: Desc)])
  @@index([providerMessageId])
  @@map("message_logs")
}

/// Visitor opt-outs (MSG-003), per site and phone/email
model OptOut {
  siteId    String   @db.Uuid
  channel   Channel
  address   String   /// @pii
  createdAt DateTime @default(now())
  @@id([siteId, channel, address])
  @@map("opt_outs")
}
```

## 7. Billing

```prisma
model Plan {
  id        String        @id @default(uuid(7)) @db.Uuid
  key       String        @unique   // essential, growth, pro
  name      String
  status    String        @default("ACTIVE")   // ACTIVE | HIDDEN | RETIRED
  sortOrder Int           @default(0)
  versions  PlanVersion[]
  @@map("plans")
}

model PlanVersion {
  id                         String   @id @default(uuid(7)) @db.Uuid
  planId                     String   @db.Uuid
  version                    Int
  monthlyPaise               BigInt
  yearlyPaise                BigInt
  setupFeePaise              BigInt   @default(0)
  features                   Json     // { blog: true, bookings: true, chatbot: false, ... }
  limits                     Json     // { sites: 1, users: 5, storageGb: 10, monthlyEmails: 5000, forms: 10, collections: 10 }
  includedCredits            Int
  creditRollover             Boolean  @default(false)
  purchasedCreditsExpireDays Int?     // null = never
  supportLevel               String   // BASIC | GROWTH | PRO
  graceDays                  Int      @default(15)
  createdAt                  DateTime @default(now())
  plan                       Plan     @relation(fields: [planId], references: [id])
  @@unique([planId, version])
  @@map("plan_versions")
}

model AddOn {
  id             String  @id @default(uuid(7)) @db.Uuid
  key            String  @unique   // chatbot, bookings, newsletter, messaging, storage10, extra-site, priority-support
  name           String
  monthlyPaise   BigInt
  yearlyPaise    BigInt
  grantsFeatures Json    // { chatbot: true }
  grantsLimits   Json    @default("{}")   // { storageGb: 10 }
  isActive       Boolean @default(true)
  @@map("add_ons")
}

model CreditPack {
  id         String  @id @default(uuid(7)) @db.Uuid
  credits    Int
  pricePaise BigInt
  isActive   Boolean @default(true)
  @@map("credit_packs")
}

/// CRD-002 configurable weights
model CreditWeight {
  feature CreditFeature @id
  weight  Int           @default(1)
  @@map("credit_weights")
}

model Subscription {
  id                   String             @id @default(uuid(7)) @db.Uuid
  clientId             String             @db.Uuid
  planVersionId        String             @db.Uuid
  cycle                BillingCycle
  status               SubscriptionStatus @default(ACTIVE)
  startDate            DateTime           @db.Date
  currentPeriodStart   DateTime           @db.Date
  currentPeriodEnd     DateTime           @db.Date
  nextRenewalDate      DateTime           @db.Date
  pricePaiseOverride   BigInt?            // PLN-003
  discountPercent      Decimal?           @db.Decimal(5, 2)
  discountPaise        BigInt?
  discountEndsAt       DateTime?
  overrideReason       String?
  extraLimits          Json               @default("{}")
  pendingPlanVersionId String?            @db.Uuid   // downgrade at renewal (SUB-005)
  cancelledAt          DateTime?
  cancelReason         String?
  createdAt            DateTime           @default(now())
  updatedAt            DateTime           @updatedAt
  client               Client             @relation(fields: [clientId], references: [id])
  items                SubscriptionItem[]
  siteLinks            SubscriptionSite[]
  @@index([clientId])
  @@index([status, nextRenewalDate])
  @@map("subscriptions")
}

model SubscriptionItem {
  id                 String       @id @default(uuid(7)) @db.Uuid
  subscriptionId     String       @db.Uuid
  addOnId            String       @db.Uuid
  quantity           Int          @default(1)
  pricePaiseOverride BigInt?
  startedAt          DateTime     @default(now())
  endedAt            DateTime?
  subscription       Subscription @relation(fields: [subscriptionId], references: [id], onDelete: Cascade)
  @@map("subscription_items")
}

/// Which sites a subscription covers (suspension follows this link)
model SubscriptionSite {
  subscriptionId String       @db.Uuid
  siteId         String       @db.Uuid
  subscription   Subscription @relation(fields: [subscriptionId], references: [id], onDelete: Cascade)
  @@id([subscriptionId, siteId])
  @@map("subscription_sites")
}

model InvoiceSeries {
  id            String @id @default(uuid(7)) @db.Uuid
  financialYear String // "2026-27"
  kind          String // INVOICE | CREDIT_NOTE | RECEIPT
  prefix        String // "WS/26-27/" (max 16 chars with the number, INV-001)
  nextNumber    Int    @default(1)
  @@unique([financialYear, kind])
  @@map("invoice_series")
}

model Invoice {
  id               String        @id @default(uuid(7)) @db.Uuid
  clientId         String        @db.Uuid
  subscriptionId   String?       @db.Uuid
  number           String?       @unique   // assigned on ISSUE, never on draft
  financialYear    String?
  status           InvoiceStatus @default(DRAFT)
  issueDate        DateTime?     @db.Date
  dueDate          DateTime?     @db.Date
  periodStart      DateTime?     @db.Date
  periodEnd        DateTime?     @db.Date
  supplierSnapshot Json?         // business details at issue time, incl. isDummy flags (INV-007)
  buyerSnapshot    Json?         // client name, address, state, GSTIN at issue time
  placeOfSupply    String?       // state code
  gstEnabled       Boolean       @default(false)
  isDummy          Boolean       @default(false)
  subtotalPaise    BigInt        @default(0)
  discountPaise    BigInt        @default(0)
  cgstPaise        BigInt        @default(0)
  sgstPaise        BigInt        @default(0)
  igstPaise        BigInt        @default(0)
  totalPaise       BigInt        @default(0)
  paidPaise        BigInt        @default(0)
  tdsPaise         BigInt        @default(0)
  pdfPath          String?
  notes            String?
  sentAt           DateTime?
  cancelledAt      DateTime?
  createdById      String?       @db.Uuid
  createdAt        DateTime      @default(now())
  updatedAt        DateTime      @updatedAt
  client           Client        @relation(fields: [clientId], references: [id])
  lines            InvoiceLine[]
  allocations      PaymentAllocation[]
  creditNotes      CreditNote[]
  @@index([clientId, status])
  @@index([status, dueDate])
  @@map("invoices")
}

model InvoiceLine {
  id            String          @id @default(uuid(7)) @db.Uuid
  invoiceId     String          @db.Uuid
  type          InvoiceLineType
  description   String
  sac           String?
  quantity      Decimal         @db.Decimal(12, 2)
  unitPaise     BigInt
  discountPaise BigInt          @default(0)
  taxablePaise  BigInt
  gstRatePct    Decimal         @default(0) @db.Decimal(5, 2)
  cgstPaise     BigInt          @default(0)
  sgstPaise     BigInt          @default(0)
  igstPaise     BigInt          @default(0)
  totalPaise    BigInt
  siteId        String?         @db.Uuid
  creditPackId  String?         @db.Uuid
  domainId      String?         @db.Uuid
  sortOrder     Int             @default(0)
  invoice       Invoice         @relation(fields: [invoiceId], references: [id], onDelete: Cascade)
  @@map("invoice_lines")
}

model CreditNote {
  id          String   @id @default(uuid(7)) @db.Uuid
  invoiceId   String   @db.Uuid
  number      String   @unique
  issueDate   DateTime @db.Date
  reason      String
  lines       Json
  totalPaise  BigInt
  pdfPath     String?
  createdById String   @db.Uuid
  createdAt   DateTime @default(now())
  invoice     Invoice  @relation(fields: [invoiceId], references: [id])
  @@map("credit_notes")
}

model Payment {
  id             String        @id @default(uuid(7)) @db.Uuid
  clientId       String        @db.Uuid
  receiptNumber  String        @unique
  amountPaise    BigInt
  tdsPaise       BigInt        @default(0)
  tdsSection     String?
  receivedOn     DateTime      @db.Date
  mode           PaymentMode
  reference      String?
  proofMediaPath String?
  status         PaymentStatus @default(RECORDED)
  reversedReason String?
  reversedAt     DateTime?
  recordedById   String        @db.Uuid
  receiptPdfPath String?
  createdAt      DateTime      @default(now())
  client         Client        @relation(fields: [clientId], references: [id])
  allocations    PaymentAllocation[]
  @@index([clientId, receivedOn(sort: Desc)])
  @@map("payments")
}

model PaymentAllocation {
  paymentId   String  @db.Uuid
  invoiceId   String  @db.Uuid
  amountPaise BigInt
  tdsPaise    BigInt  @default(0)
  payment     Payment @relation(fields: [paymentId], references: [id])
  invoice     Invoice @relation(fields: [invoiceId], references: [id])
  @@id([paymentId, invoiceId])
  @@map("payment_allocations")
}

model CreditWallet {
  clientId         String    @id @db.Uuid
  includedBalance  Int       @default(0)   // cached; the ledger is the truth (CRD-004)
  purchasedBalance Int       @default(0)
  cycleResetAt     DateTime?
  lowAlertSentAt   DateTime?
  updatedAt        DateTime  @updatedAt
  client           Client    @relation(fields: [clientId], references: [id])
  entries          CreditLedgerEntry[]
  @@map("credit_wallets")
}

model CreditLedgerEntry {
  id            BigInt         @id @default(autoincrement())
  clientId      String         @db.Uuid
  type          LedgerType
  bucket        CreditBucket
  amount        Int            // positive for grant/purchase/refund, negative for consume/expire
  balanceAfter  Int
  siteId        String?        @db.Uuid
  feature       CreditFeature?
  referenceType String?        // MESSAGE_LOG | CHAT_MESSAGE | INVOICE | MANUAL
  referenceId   String?
  note          String?
  actorId       String?        @db.Uuid
  createdAt     DateTime       @default(now())
  wallet        CreditWallet   @relation(fields: [clientId], references: [clientId])
  @@index([clientId, createdAt(sort: Desc)])
  @@unique([referenceType, referenceId, type])   // one consume per message
  @@map("credit_ledger_entries")
}
```

## 8. Products, support, operations

```prisma
model Product {
  id               String   @id @default(uuid(7)) @db.Uuid
  key              String   @unique   // epadm, hotel-manager
  name             String
  webhookUrl       String?
  webhookSecretEnc String?
  plans            Json     // [{ key, name, features, limits, monthlyPaise, yearlyPaise }]
  createdAt        DateTime @default(now())
  licences         ProductLicence[]
  keys             IntegrationKey[]
  @@map("products")
}

model ProductLicence {
  id               String        @id @default(uuid(7)) @db.Uuid
  productId        String        @db.Uuid
  clientId         String        @db.Uuid
  externalTenantId String
  planKey          String
  status           LicenceStatus
  features         Json
  limits           Json
  validUntil       DateTime
  graceUntil       DateTime?
  subscriptionId   String?       @db.Uuid
  updatedAt        DateTime      @updatedAt
  createdAt        DateTime      @default(now())
  product          Product       @relation(fields: [productId], references: [id])
  client           Client        @relation(fields: [clientId], references: [id])
  @@unique([productId, externalTenantId])
  @@index([productId, updatedAt])
  @@map("product_licences")
}

model IntegrationKey {
  id         String    @id @default(uuid(7)) @db.Uuid
  productId  String    @db.Uuid
  keyHash    String    @unique
  keyPrefix  String
  label      String
  lastUsedAt DateTime?
  expiresAt  DateTime?
  revokedAt  DateTime?
  createdAt  DateTime  @default(now())
  product    Product   @relation(fields: [productId], references: [id])
  @@map("integration_keys")
}

model UsageReport {
  id             String   @id @default(uuid(7)) @db.Uuid
  productId      String   @db.Uuid
  licenceId      String   @db.Uuid
  metric         String   // students, rooms, outlets
  value          Int
  periodStart    DateTime @db.Date
  idempotencyKey String   @unique
  createdAt      DateTime @default(now())
  @@index([licenceId, metric, periodStart])
  @@map("usage_reports")
}

model SupportTicket {
  id                 String         @id @default(uuid(7)) @db.Uuid
  number             Int            @unique @default(autoincrement())
  clientId           String         @db.Uuid
  siteId             String?        @db.Uuid
  subject            String
  category           TicketCategory
  priority           TicketPriority @default(NORMAL)
  status             TicketStatus   @default(OPEN)
  assigneeId         String?        @db.Uuid
  firstResponseDueAt DateTime?
  firstRespondedAt   DateTime?
  quotePaise         BigInt?        // SUP-003
  quoteAcceptedAt    DateTime?
  invoiceId          String?        @db.Uuid
  createdByType      ActorType
  createdById        String         @db.Uuid
  createdAt          DateTime       @default(now())
  updatedAt          DateTime       @updatedAt
  client             Client         @relation(fields: [clientId], references: [id])
  messages           TicketMessage[]
  @@index([status, firstResponseDueAt])
  @@map("support_tickets")
}

model TicketMessage {
  id          String        @id @default(uuid(7)) @db.Uuid
  ticketId    String        @db.Uuid
  authorType  ActorType
  authorId    String        @db.Uuid
  body        String
  isInternal  Boolean       @default(false)
  attachments String[]      // private media paths
  createdAt   DateTime      @default(now())
  ticket      SupportTicket @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  @@map("ticket_messages")
}

model AuditLog {
  id             BigInt    @id @default(autoincrement())
  actorType      ActorType
  actorId        String?
  impersonatedBy String?   @db.Uuid   // staff id when viewing as client
  clientId       String?   @db.Uuid
  siteId         String?   @db.Uuid
  action         String    // "invoice.issue", "content.publish"
  entityType     String
  entityId       String
  before         Json?
  after          Json?
  ip             String?
  requestId      String?
  createdAt      DateTime  @default(now())
  @@index([clientId, createdAt(sort: Desc)])
  @@index([siteId, createdAt(sort: Desc)])
  @@index([entityType, entityId])
  @@map("audit_logs")
}

model Job {
  id          String    @id @default(uuid(7)) @db.Uuid
  type        String    // "provision.site", "domain.check", "revalidate", "message.send", ...
  payload     Json
  status      JobStatus @default(QUEUED)
  priority    Int       @default(0)
  runAt       DateTime  @default(now())
  attempts    Int       @default(0)
  maxAttempts Int       @default(5)
  lockedAt    DateTime?
  lockedBy    String?
  lastError   String?
  dedupeKey   String?   @unique
  createdAt   DateTime  @default(now())
  finishedAt  DateTime?
  @@index([status, runAt, priority])
  @@map("jobs")
}

model WebhookDelivery {
  id             String    @id @default(uuid(7)) @db.Uuid
  target         String    // REVALIDATE | PRODUCT
  url            String
  siteId         String?   @db.Uuid
  productId      String?   @db.Uuid
  event          String
  body           Json
  status         JobStatus @default(QUEUED)
  attempts       Int       @default(0)
  lastStatusCode Int?
  lastError      String?
  nextAttemptAt  DateTime  @default(now())
  createdAt      DateTime  @default(now())
  @@index([status, nextAttemptAt])
  @@map("webhook_deliveries")
}

model Setting {
  key         String   @id      // "business.legalName", "invoice.gstEnabled", "drivers.sms" ...
  value       Json
  isSecret    Boolean  @default(false)   // value encrypted when true
  isDummy     Boolean  @default(false)   // INV-007
  updatedById String?  @db.Uuid
  updatedAt   DateTime @updatedAt
  @@map("settings")
}

model IndustryPreset {
  key         String   @id   // construction, travel, clinic, school, hotel, services, generic
  name        String
  schema      Json           // starting ContentSchema definition
  seedContent Json           // starting entries, menus, settings
  addOnHints  String[]
  updatedAt   DateTime @updatedAt
  @@map("industry_presets")
}

model IdempotencyRecord {
  key        String   @id    // "<scope>:<Idempotency-Key>"
  response   Json
  statusCode Int
  createdAt  DateTime @default(now())
  @@map("idempotency_records")
}
```

## 9. SQL that Prisma cannot express

Put these in a hand-written migration `0002_rls_and_extras/migration.sql`, run after the first Prisma migration.

### Roles

```sql
-- the migration role owns tables; the app connects as app_user (no BYPASSRLS)
CREATE ROLE app_user LOGIN PASSWORD 'set-from-secret-manager' NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user;
-- append-only tables for the app (SEC-025, CRD-004)
REVOKE UPDATE, DELETE ON audit_logs FROM app_user;
REVOKE UPDATE, DELETE ON credit_ledger_entries FROM app_user;
```

### Request context helpers

```sql
CREATE OR REPLACE FUNCTION app_is_staff() RETURNS boolean LANGUAGE sql STABLE AS
$$ SELECT coalesce(current_setting('app.is_staff', true), 'false')::boolean $$;

CREATE OR REPLACE FUNCTION app_site_ids() RETURNS uuid[] LANGUAGE sql STABLE AS
$$ SELECT coalesce(nullif(current_setting('app.site_ids', true), ''), '{}')::uuid[] $$;

CREATE OR REPLACE FUNCTION app_client_id() RETURNS uuid LANGUAGE sql STABLE AS
$$ SELECT nullif(current_setting('app.client_id', true), '')::uuid $$;
```

Every request runs its tenant queries through `withTenant(ctx, fn)` in `packages/db`. It opens `prisma.$transaction`, first runs `SELECT set_config('app.site_ids', $1, true), set_config('app.client_id', $2, true), set_config('app.is_staff', $3, true)`, then calls `fn(tx)`. A lint rule bans importing the raw Prisma client anywhere else. Scoped developers (RBAC-006) get `is_staff = false` and `site_ids` = their assigned sites. Public API routes and jobs use a system context that sets `site_ids` to the single site being served.

### Policies

Table names are snake_case (`@@map`), but column names keep Prisma's camelCase field names, so SQL must quote them (`"siteId"`). Pattern for every table with a `site``Id` column (for `sites` itself, compare `id`):

```sql
ALTER TABLE content_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_entries FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON content_entries
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));
```

| Policy type | Tables |
| --- | --- |
| By `"siteId"` (pattern above) | sites (on `id`), site_memberships, site_settings, domains, deployments, provision_steps, content_schemas, content_entries, content_versions, menus, media, media_usages, redirects, forms, enquiries, enquiry_notes, booking_services, availability, blackout_dates, bookings, subscribers, campaigns, chatbot_configs, knowledge_chunks, chat_conversations, chat_messages, alert_rules, message_logs, opt_outs |
| By `"siteId"`, platform rows readable | message_templates: `USING ("siteId" IS NULL OR app_is_staff() OR "siteId" = ANY (app_site_ids()))` |
| By `"clientId"`: `USING (app_is_staff() OR "clientId" = app_client_id())` | clients (on `id`), contacts, client_users, subscriptions, invoices, payments, credit_wallets, credit_ledger_entries, support_tickets, product_licences |
| Staff only: `USING (app_is_staff())` | staff_users, staff_site_scopes, plans, plan_versions, add_ons, credit_packs, credit_weights, settings, products, integration_keys, usage_reports, jobs, webhook_deliveries, industry_presets, invoice_series, audit_logs (clients read their own activity through a server function that filters by client) |

Campaign sends, subscription items, subscription sites, invoice lines, credit notes, payment allocations, ticket messages and content versions inherit access through their parent: add the parent key column to each (as in `ContentVersion.siteId`) and use the same pattern, so no policy needs a join.

### Constraints and indexes

```sql
-- BKG-003: single-capacity services are also protected at database level.
-- "singleCapacity" is copied from the service (capacityPerSlot = 1) when the booking is inserted.
-- Multi-capacity services are checked inside a SERIALIZABLE transaction (section 10).
CREATE UNIQUE INDEX bookings_single_slot ON bookings ("serviceId", "slotStart")
  WHERE status IN ('PENDING', 'CONFIRMED') AND "singleCapacity";

CREATE INDEX content_entries_data_gin ON content_entries USING gin (data jsonb_path_ops);
CREATE INDEX content_entries_published ON content_entries ("siteId", "typeKey", "sortOrder")
  WHERE status = 'PUBLISHED' AND "deletedAt" IS NULL;

CREATE INDEX knowledge_chunks_embedding ON knowledge_chunks USING hnsw (embedding vector_cosine_ops);

CREATE INDEX enquiries_search ON enquiries USING gin (
  (coalesce(name,'') || ' ' || coalesce(phone,'') || ' ' || coalesce(email::text,'')) gin_trgm_ops);

ALTER TABLE credit_ledger_entries ADD CONSTRAINT ledger_amount_nonzero CHECK (amount <> 0);
ALTER TABLE invoices ADD CONSTRAINT invoice_number_len CHECK (number IS NULL OR length(number) <= 16);
ALTER TABLE sites ADD CONSTRAINT site_slug_format CHECK (slug ~ '^[a-z0-9](-?[a-z0-9]){2,39}$');
```

## 10. Key transactional rules

| Operation | Rule |
| --- | --- |
| Issue invoice | One transaction: lock the `InvoiceSeries` row (`SELECT ... FOR UPDATE`), take `nextNumber`, format it, increment, then set the invoice `number`, `issueDate`, supplier and buyer snapshots, `isDummy` (true if any supplier setting is dummy), status ISSUED. Numbers never skip or repeat. |
| Record payment | One transaction: insert Payment and allocations, update each invoice's `paidPaise`, `tdsPaise` and status, write the audit row, enqueue jobs for receipt PDF, email and site restore. |
| Consume credits | `SELECT ... FOR UPDATE` on the wallet row; spend included credits first, then purchased; insert a ledger entry with `balanceAfter`; update cached balances. The unique `(referenceType, referenceId, type)` stops double charging on retries. If the balance is short, return `INSUFFICIENT_CREDITS` and let the caller degrade (CRD-005). |
| Create booking | `SERIALIZABLE` transaction: count PENDING/CONFIRMED bookings for `(serviceId, slotStart)`; reject if at capacity; insert. Retry once on a serialisation error, then show "slot just taken". |
| Publish entry | Copy `draftData` to `data` and `draftSeo` to `seo`, insert a ContentVersion, delete versions beyond the newest 20, then enqueue revalidation and chatbot re-index jobs. |
| Renewal run | Daily at 02:00 IST: issue renewal invoices for subscriptions whose `nextRenewalDate` is within 7 days and have no invoice for the next period; then move statuses to DUE, GRACE or SUSPENDED from due date and grace days; enqueue reminders. |
| Credit cycle reset | On each subscription period start: expire unused included credits (unless rollover), grant the plan's included credits, record both in the ledger. |

## 11. Seed data

`bun db:seed` creates: the Owner staff user from env (`SEED_OWNER_EMAIL`, `SEED_OWNER_PASSWORD`); all `RolePermission` rows; 3 plans with version 1 at the proposed prices; add-ons, credit packs and credit weights; the 7 industry presets; Settings with dummy business values and `isDummy = true`; invoice series for the current financial year; platform message templates; and 3 demo clients (construction, travel, clinic), each with one site, content, 20 enquiries, 10 bookings, an issued invoice, a part payment and some credit usage.
