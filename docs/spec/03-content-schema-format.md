# Content schema format

Each site's content is described by one JSON document stored in `ContentSchema.definition`. The Hub schema editor writes it, the Dashboard draws its forms from it, the API validates every write against it, and `platform types pull` turns it into TypeScript types for the site's code. This tab defines the format exactly and gives a complete example for a construction company.

## 1. TypeScript definition of the format

This lives in `packages/sdk/src/schema/types.ts` and is the single source of truth for both the Platform and the SDK.

```ts
export type SiteSchema = {
  formatVersion: 1;
  settings: FieldDef[];            // extra fields added to Site settings (on top of built-in ones)
  singletons: SingletonDef[];      // fixed pages: home, about, contact...
  collections: CollectionDef[];    // lists: projects, services...
  forms: FormDef[];                // enquiry forms (mirrored into the Form table on publish)
  menus: MenuDef[];                // header, footer
};

export type SingletonDef = {
  key: string;                     // ^[a-z][a-z0-9-]{1,39}$, unique across singletons + collections
  name: string;                    // "Home page"
  route?: string;                  // "/" — used for preview links, sitemap, chatbot sources
  description?: string;            // help shown at the top of the editor
  seo: boolean;                    // show SEO panel
  sections: SectionDef[];
};

export type SectionDef = {
  key: string;                     // "hero"
  name: string;                    // "Hero banner"
  description?: string;
  fields: FieldDef[];
};

export type CollectionDef = {
  key: string;                     // "projects"
  name: string;                    // "Projects"
  singular: string;                // "Project"
  icon?: string;                   // lucide icon name
  builtIn?: BuiltInKey;            // set for built-in collections; their base fields are fixed
  route?: string;                  // "/projects/[slug]" — for preview, sitemap, chatbot links
  titleField: string;              // field key used as the record title
  slugFrom?: string;               // field key to build slug from; omit = no slug (e.g. testimonials)
  defaultSort: { field: string | "sortOrder" | "publishedAt"; dir: "asc" | "desc" };
  listColumns: string[];           // field keys shown in the Dashboard list
  features: {
    seo: boolean; featured: boolean; scheduling: boolean; dragSort: boolean; drafts: boolean;
  };
  maxItems?: number;
  fields: FieldDef[];
};

export type BuiltInKey =
  | "testimonials" | "faqs" | "team" | "gallery" | "posts" | "banners" | "notices";

export type FieldDef = {
  key: string;                     // ^[a-z][a-zA-Z0-9]{0,39}$ (camelCase, becomes a TS property)
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  placeholder?: string;
  default?: unknown;
  showInList?: boolean;
  filterable?: boolean;
  translatable?: boolean;          // reserved for multi-language
  hidden?: boolean;                // set when a field is "removed" (CMS-004)
  validation?: {
    minLength?: number; maxLength?: number; pattern?: string; patternMessage?: string;
    min?: number; max?: number; minItems?: number; maxItems?: number;
  };
  // type-specific options:
  options?: { value: string; label: string }[];   // select, multiSelect
  aspectRatio?: string;            // image, gallery: "16:9", "4:3", "1:1", "free"
  accept?: string[];               // file: ["application/pdf"]
  reference?: { collection: string; multiple: boolean };
  fields?: FieldDef[];             // repeater, group
  richText?: { headings: (2 | 3 | 4)[]; tables: boolean; images: boolean };
};

export type FieldType =
  | "text" | "textarea" | "richText" | "number" | "price" | "boolean"
  | "date" | "datetime" | "select" | "multiSelect" | "image" | "gallery" | "file"
  | "video" | "link" | "reference" | "repeater" | "group" | "location" | "color" | "slug";

export type FormDef = {
  key: string;                     // "contact", "quote-request"
  name: string;
  fields: FieldDef[];              // allowed types: text, textarea, select, multiSelect, boolean, date, number, file
  consentText: string;             // shown next to the consent checkbox (PRV-002)
  successMessage: string;
};

export type MenuDef = { key: string; name: string; maxDepth: 1 | 2 };
```

## 2. Stored value shapes

How each field type is stored inside `ContentEntry.data` and returned by the Content API.

| Type | Stored value | API returns |
| --- | --- | --- |
| text, textarea | `string` | same |
| richText | `{ doc: TipTapJSON }` | `{ html: string, text: string }` (sanitised HTML + plain text for previews) |
| number | `number` | same |
| price | `number` (paise, integer) | `{ paise: number, formatted: "₹1,25,000" }` |
| boolean | `boolean` | same |
| date / datetime | ISO string (UTC) | ISO string + `formatted` in site timezone |
| select | `string` | `{ value, label }` |
| multiSelect | `string[]` | `{ value, label }[]` |
| image | `{ mediaId: string, alt?: string }` (alt overrides media alt) | `{ url, width, height, alt, blurDataUrl, focalX, focalY }` |
| gallery | `{ mediaId, alt? }[]` | array of image objects |
| file | `{ mediaId }` | `{ url, fileName, sizeBytes, mime }` |
| video | `string` URL | `{ url, provider: "youtube" or "vimeo", embedUrl, id }` |
| link | `{ type: "internal", entryId } or { type: "external", url }` plus `newTab: boolean` | `{ href, newTab, label? }` with internal links resolved to paths using the target's `route` |
| reference | `string` or `string[]` (entry IDs) | resolved item summaries (id, slug, title, href, first image) one level deep |
| repeater | `object[]` | array with each sub-field resolved |
| group | `object` | object with sub-fields resolved |
| location | `{ address, lat, lng }` | plus `mapsUrl` |
| color | `"#1F6FEB"` | same |
| slug | `string` | same (also exposed as the item's `slug`) |

## 3. Validation rules

The Platform builds a Zod schema from the definition with `buildZod(def)` in `packages/sdk/src/schema/zod.ts`, shared by Dashboard forms and API writes.

- **SCH-001** Keys are unique within their level; collection and singleton keys share one namespace; reserved keys: `settings`, `menus`, `posts` (unless builtIn), `free-pages`, `api`, `media`.
- **SCH-002** `required` applies only when publishing. Drafts may be incomplete, so clients can save half-finished work; the Publish button lists missing required fields.
- **SCH-003** Image fields cannot be published without alt text (MED-003).
- **SCH-004** Reference targets must exist in the same schema; references to unpublished items are allowed in drafts but block publishing with a clear message.
- **SCH-005** Repeater and group nesting depth is at most 2.
- **SCH-006** A schema publish is rejected if it changes the `type` of a field that already holds data, unless the editor chose "Convert" and a converter exists (text to textarea, textarea to richText, select to multiSelect, number to price).
- **SCH-007** Built-in collections keep their base fields (see section 4); sites may add fields to them but not remove base fields.

## 4. Built-in collections

| Key | Base fields | Notes |
| --- | --- | --- |
| testimonials | name (text, req), role (text), company (text), quote (textarea, req, max 600), rating (number 1-5), photo (image 1:1), source (select: google, website, video, other), videoUrl (video) | SDK: `getTestimonials()`, JSON-LD Review on request |
| faqs | question (text, req), answer (richText, req), category (select, options per site) | SDK adds FAQ JSON-LD; chatbot indexes these first |
| team | name (text, req), role (text, req), photo (image 1:1), bio (richText), email, phone, socials (repeater: platform, url), order via dragSort |  |
| gallery | title (text), images (gallery, req), category (select), date (date) |  |
| posts | title, slug, cover (image 16:9), excerpt (textarea, max 300), body (richText, req), categories (multiSelect from post categories), tags (multiSelect free), author (reference team) | `route: "/blog/[slug]"` default; RSS |
| banners | title (text), subtitle (textarea), image (image), mobileImage (image), cta (link), placement (select: home-hero, top-strip, popup), startAt, endAt | SDK `getBanners(placement)` returns only active ones |
| notices | title (text, req), body (richText), attachment (file), date (date, req), isImportant (boolean) | Common for schools and hospitals |

## 5. Complete example: Acme Builders (construction preset)

```json
{
  "formatVersion": 1,
  "settings": [
    { "key": "yearsInBusiness", "label": "Years in business", "type": "number", "validation": { "min": 0, "max": 200 } },
    { "key": "isoCertified", "label": "ISO certified", "type": "boolean" }
  ],
  "singletons": [
    {
      "key": "home", "name": "Home page", "route": "/", "seo": true,
      "sections": [
        { "key": "hero", "name": "Hero banner", "fields": [
          { "key": "eyebrow", "label": "Small heading", "type": "text", "validation": { "maxLength": 40 } },
          { "key": "title", "label": "Main heading", "type": "text", "required": true, "validation": { "maxLength": 80 } },
          { "key": "subtitle", "label": "Sub heading", "type": "textarea", "validation": { "maxLength": 200 } },
          { "key": "background", "label": "Background image", "type": "image", "required": true, "aspectRatio": "16:9" },
          { "key": "video", "label": "Background video (optional)", "type": "video" },
          { "key": "primaryCta", "label": "Main button", "type": "link", "required": true },
          { "key": "secondaryCta", "label": "Second button", "type": "link" }
        ]},
        { "key": "stats", "name": "Numbers strip", "fields": [
          { "key": "items", "label": "Numbers", "type": "repeater", "validation": { "minItems": 2, "maxItems": 6 }, "fields": [
            { "key": "value", "label": "Number", "type": "text", "required": true, "placeholder": "250+" },
            { "key": "label", "label": "Label", "type": "text", "required": true, "placeholder": "Projects delivered" }
          ]}
        ]},
        { "key": "servicesIntro", "name": "Services section", "fields": [
          { "key": "title", "label": "Heading", "type": "text", "required": true },
          { "key": "intro", "label": "Intro text", "type": "textarea" },
          { "key": "featured", "label": "Services to show", "type": "reference", "reference": { "collection": "services", "multiple": true }, "validation": { "maxItems": 6 } }
        ]},
        { "key": "featuredProjects", "name": "Featured projects", "fields": [
          { "key": "title", "label": "Heading", "type": "text", "required": true },
          { "key": "projects", "label": "Projects", "type": "reference", "reference": { "collection": "projects", "multiple": true }, "validation": { "maxItems": 6 } }
        ]},
        { "key": "whyUs", "name": "Why choose us", "fields": [
          { "key": "title", "label": "Heading", "type": "text", "required": true },
          { "key": "points", "label": "Points", "type": "repeater", "validation": { "maxItems": 8 }, "fields": [
            { "key": "icon", "label": "Icon", "type": "select", "options": [
              { "value": "shield", "label": "Safety" }, { "value": "clock", "label": "On time" },
              { "value": "award", "label": "Quality" }, { "value": "users", "label": "Team" } ] },
            { "key": "title", "label": "Title", "type": "text", "required": true },
            { "key": "text", "label": "Text", "type": "textarea" }
          ]}
        ]},
        { "key": "cta", "name": "Bottom call to action", "fields": [
          { "key": "title", "label": "Heading", "type": "text", "required": true },
          { "key": "text", "label": "Text", "type": "textarea" },
          { "key": "button", "label": "Button", "type": "link", "required": true }
        ]}
      ]
    },
    {
      "key": "about", "name": "About page", "route": "/about", "seo": true,
      "sections": [
        { "key": "intro", "name": "Introduction", "fields": [
          { "key": "title", "label": "Heading", "type": "text", "required": true },
          { "key": "body", "label": "Story", "type": "richText", "required": true, "richText": { "headings": [2, 3], "tables": false, "images": true } },
          { "key": "image", "label": "Image", "type": "image", "aspectRatio": "4:3" }
        ]},
        { "key": "milestones", "name": "Milestones", "fields": [
          { "key": "items", "label": "Milestones", "type": "repeater", "fields": [
            { "key": "year", "label": "Year", "type": "text", "required": true, "validation": { "pattern": "^\\d{4}$", "patternMessage": "Enter a 4-digit year" } },
            { "key": "title", "label": "What happened", "type": "text", "required": true }
          ]}
        ]},
        { "key": "certifications", "name": "Certifications", "fields": [
          { "key": "items", "label": "Certificates", "type": "repeater", "fields": [
            { "key": "name", "label": "Name", "type": "text", "required": true },
            { "key": "logo", "label": "Logo", "type": "image", "aspectRatio": "free" },
            { "key": "document", "label": "Certificate PDF", "type": "file", "accept": ["application/pdf"] }
          ]}
        ]}
      ]
    },
    {
      "key": "contact", "name": "Contact page", "route": "/contact", "seo": true,
      "sections": [
        { "key": "main", "name": "Main", "fields": [
          { "key": "title", "label": "Heading", "type": "text", "required": true },
          { "key": "text", "label": "Text", "type": "textarea" },
          { "key": "offices", "label": "Offices", "type": "repeater", "fields": [
            { "key": "name", "label": "Office name", "type": "text", "required": true },
            { "key": "location", "label": "Location", "type": "location", "required": true },
            { "key": "phone", "label": "Phone", "type": "text" }
          ]}
        ]}
      ]
    }
  ],
  "collections": [
    {
      "key": "services", "name": "Services", "singular": "Service", "icon": "hard-hat",
      "route": "/services/[slug]", "titleField": "title", "slugFrom": "title",
      "defaultSort": { "field": "sortOrder", "dir": "asc" }, "listColumns": ["title", "shortDescription"],
      "features": { "seo": true, "featured": true, "scheduling": false, "dragSort": true, "drafts": true },
      "fields": [
        { "key": "title", "label": "Service name", "type": "text", "required": true, "validation": { "maxLength": 60 } },
        { "key": "shortDescription", "label": "Short description", "type": "textarea", "required": true, "validation": { "maxLength": 180 } },
        { "key": "icon", "label": "Icon image", "type": "image", "aspectRatio": "1:1" },
        { "key": "cover", "label": "Cover image", "type": "image", "aspectRatio": "16:9" },
        { "key": "body", "label": "Details", "type": "richText", "richText": { "headings": [2, 3], "tables": true, "images": true } },
        { "key": "highlights", "label": "Highlights", "type": "repeater", "fields": [
          { "key": "text", "label": "Highlight", "type": "text", "required": true } ] },
        { "key": "brochure", "label": "Brochure", "type": "file", "accept": ["application/pdf"] },
        { "key": "slug", "label": "URL", "type": "slug", "required": true }
      ]
    },
    {
      "key": "projects", "name": "Projects", "singular": "Project", "icon": "building-2",
      "route": "/projects/[slug]", "titleField": "title", "slugFrom": "title",
      "defaultSort": { "field": "completedOn", "dir": "desc" },
      "listColumns": ["title", "status", "city", "completedOn"],
      "features": { "seo": true, "featured": true, "scheduling": true, "dragSort": false, "drafts": true },
      "fields": [
        { "key": "title", "label": "Project name", "type": "text", "required": true },
        { "key": "status", "label": "Status", "type": "select", "required": true, "filterable": true, "options": [
          { "value": "ongoing", "label": "Ongoing" }, { "value": "completed", "label": "Completed" }, { "value": "upcoming", "label": "Upcoming" } ] },
        { "key": "category", "label": "Category", "type": "select", "filterable": true, "options": [
          { "value": "roads", "label": "Roads and highways" }, { "value": "buildings", "label": "Buildings" },
          { "value": "bridges", "label": "Bridges" }, { "value": "mining", "label": "Mining" } ] },
        { "key": "client", "label": "Client", "type": "text" },
        { "key": "city", "label": "City", "type": "text", "filterable": true },
        { "key": "location", "label": "Location on map", "type": "location" },
        { "key": "value", "label": "Project value", "type": "price", "help": "Leave empty to hide" },
        { "key": "startedOn", "label": "Started", "type": "date" },
        { "key": "completedOn", "label": "Completed", "type": "date" },
        { "key": "cover", "label": "Cover image", "type": "image", "required": true, "aspectRatio": "4:3" },
        { "key": "gallery", "label": "Photos", "type": "gallery", "aspectRatio": "free", "validation": { "maxItems": 40 } },
        { "key": "summary", "label": "Summary", "type": "textarea", "required": true, "validation": { "maxLength": 300 } },
        { "key": "body", "label": "Full description", "type": "richText" },
        { "key": "services", "label": "Services used", "type": "reference", "reference": { "collection": "services", "multiple": true } },
        { "key": "slug", "label": "URL", "type": "slug", "required": true }
      ]
    },
    {
      "key": "equipment", "name": "Equipment fleet", "singular": "Equipment", "icon": "truck",
      "titleField": "name", "defaultSort": { "field": "sortOrder", "dir": "asc" },
      "listColumns": ["name", "quantity"],
      "features": { "seo": false, "featured": false, "scheduling": false, "dragSort": true, "drafts": false },
      "fields": [
        { "key": "name", "label": "Machine", "type": "text", "required": true },
        { "key": "quantity", "label": "Quantity", "type": "number", "validation": { "min": 1 } },
        { "key": "photo", "label": "Photo", "type": "image", "aspectRatio": "4:3" }
      ]
    },
    { "key": "testimonials", "builtIn": "testimonials", "name": "Testimonials", "singular": "Testimonial",
      "titleField": "name", "defaultSort": { "field": "sortOrder", "dir": "asc" }, "listColumns": ["name", "company"],
      "features": { "seo": false, "featured": true, "scheduling": false, "dragSort": true, "drafts": false }, "fields": [] },
    { "key": "faqs", "builtIn": "faqs", "name": "FAQs", "singular": "FAQ",
      "titleField": "question", "defaultSort": { "field": "sortOrder", "dir": "asc" }, "listColumns": ["question"],
      "features": { "seo": false, "featured": false, "scheduling": false, "dragSort": true, "drafts": false }, "fields": [] }
  ],
  "forms": [
    {
      "key": "quote", "name": "Request a quote",
      "consentText": "I agree that Acme Builders may contact me about my request and store my details as described in the privacy policy.",
      "successMessage": "Thank you. Our team will call you within one working day.",
      "fields": [
        { "key": "name", "label": "Your name", "type": "text", "required": true, "validation": { "maxLength": 80 } },
        { "key": "phone", "label": "Mobile number", "type": "text", "required": true, "validation": { "pattern": "^[6-9]\\d{9}$", "patternMessage": "Enter a 10-digit Indian mobile number" } },
        { "key": "email", "label": "Email", "type": "text" },
        { "key": "projectType", "label": "Project type", "type": "select", "options": [
          { "value": "residential", "label": "Residential" }, { "value": "commercial", "label": "Commercial" }, { "value": "infrastructure", "label": "Infrastructure" } ] },
        { "key": "message", "label": "Tell us about the project", "type": "textarea", "validation": { "maxLength": 2000 } }
      ]
    }
  ],
  "menus": [ { "key": "header", "name": "Header menu", "maxDepth": 2 }, { "key": "footer", "name": "Footer menu", "maxDepth": 1 } ]
}
```

## 6. Generated types for the example

`bun platform types pull acme-builders` writes `sites/acme-builders/platform.d.ts`. Excerpt:

```ts
import type { Image, Link, RichText, Price, Ref, Location, Select, FileAsset, Video } from "@platform/sdk";

export interface HomePage {
  hero: { eyebrow?: string; title: string; subtitle?: string; background: Image; video?: Video; primaryCta: Link; secondaryCta?: Link };
  stats: { items: { value: string; label: string }[] };
  servicesIntro: { title: string; intro?: string; featured?: Ref<"services">[] };
  featuredProjects: { title: string; projects?: Ref<"projects">[] };
  whyUs: { title: string; points?: { icon?: Select<"shield" | "clock" | "award" | "users">; title: string; text?: string }[] };
  cta: { title: string; text?: string; button: Link };
}

export interface Project {
  id: string; slug: string; href: string; isFeatured: boolean; publishedAt: string;
  title: string;
  status: Select<"ongoing" | "completed" | "upcoming">;
  category?: Select<"roads" | "buildings" | "bridges" | "mining">;
  client?: string; city?: string; location?: Location; value?: Price;
  startedOn?: string; completedOn?: string;
  cover: Image; gallery?: Image[]; summary: string; body?: RichText;
  services?: Ref<"services">[];
}

export interface PlatformSchema {
  singletons: { home: HomePage; about: AboutPage; contact: ContactPage };
  collections: { services: Service; projects: Project; equipment: Equipment; testimonials: Testimonial; faqs: Faq };
  forms: { quote: QuoteForm };
  settings: SiteSettings & { yearsInBusiness?: number; isoCertified?: boolean };
}
```

The site passes `PlatformSchema` to `createPlatformClient<PlatformSchema>()`, so `getPage("home")` returns `HomePage` and `getCollection("projects")` returns `Project[]` with full autocomplete. Required fields are non-optional in the types because the API only serves published content, which passed required checks (SCH-002).
