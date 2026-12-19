# Spec index

How to read a section: grep -n "^## SPEC-13" docs/spec/00-specification.md, then read to the next "## SPEC-".
Other files: grep -n "^##" docs/spec/<file>.md and read one numbered section.

## Requirement prefixes
| Prefix | File | Section |
| --- | --- | --- |
| D- (decisions) | 00-specification.md | SPEC-01 Document control |
| RBAC | 00-specification.md | SPEC-04 Personas, roles and permissions |
| ARC | 00-specification.md | SPEC-05 System architecture |
| (onboarding, presets) | 00-specification.md | SPEC-06 Client onboarding and site provisioning |
| CMS, MED | 00-specification.md | SPEC-07 Content model and client Dashboard |
| SITE, DEP | 00-specification.md | SPEC-08 Custom site delivery |
| DOM | 00-specification.md | SPEC-09 Domains, SSL and DNS |
| ADP, CRD, ENQ, BKG, BLG, NWS, BOT, MSG, ANL | 00-specification.md | SPEC-10 Integrations and add-ons |
| PLN, SUB, INV, PAY, SUP, EXT | 00-specification.md | SPEC-11 Hub: clients, plans, subscriptions, billing, support |
| INT | 00-specification.md | SPEC-12 Sector product integration contract |
| DB | 00-specification.md + 01-database-schema.md | SPEC-13 Data model; schema file sections 1-11 |
| API | 00-specification.md | SPEC-14 API specification |
| SEC, PRV, BCK | 00-specification.md | SPEC-15 Security, privacy and compliance |
| ENV, OPS | 00-specification.md + 05-environment-variables.md | SPEC-16 Tech stack...; env file section 4 |
| DS, UX-H, UX-D, A11Y, FMT | 00-specification.md | SPEC-17 Design requirements |
| (prices) | 00-specification.md | SPEC-18 Pricing and packaging |
| (phases, gates) | 00-specification.md | SPEC-19 Build roadmap and phases |
| SCH | 03-content-schema-format.md | 3. Validation rules |
| SDK | 04-sdk-reference.md | 8. Rules for site developers |
| T-Pn | 06-acceptance-tests.md | Pn section |

## Screens
| Screen | File | Section |
| --- | --- | --- |
| Conventions for every screen | 02-screen-specs.md | 1 |
| Authentication | 02-screen-specs.md | 2 |
| Hub: Home | 02-screen-specs.md | 3.1 Home |
| Hub: Clients list | 02-screen-specs.md | 3.2 Clients list |
| Hub: New client wizard | 02-screen-specs.md | 3.3 New client wizard |
| Hub: Client 360° | 02-screen-specs.md | 3.4 Client 360° |
| Hub: Sites list | 02-screen-specs.md | 3.5 Sites list |
| Hub: Schema editor | 02-screen-specs.md | 3.6 Schema editor |
| Hub: Plans and catalogue | 02-screen-specs.md | 3.7 Plans and catalogue |
| Hub: Subscriptions | 02-screen-specs.md | 3.8 Subscriptions |
| Hub: Invoices | 02-screen-specs.md | 3.9 Invoices |
| Hub: Payments | 02-screen-specs.md | 3.10 Payments |
| Hub: Domains | 02-screen-specs.md | 3.11 Domains |
| Hub: Messages | 02-screen-specs.md | 3.12 Messages |
| Hub: Support | 02-screen-specs.md | 3.13 Support |
| Hub: Products | 02-screen-specs.md | 3.14 Products |
| Hub: Reports | 02-screen-specs.md | 3.15 Reports |
| Hub: Settings | 02-screen-specs.md | 3.16 Settings |
| Hub: System | 02-screen-specs.md | 3.17 System |
| Dashboard: Overview | 02-screen-specs.md | 4.1 Overview |
| Dashboard: Pages | 02-screen-specs.md | 4.2 Pages |
| Dashboard: Collections | 02-screen-specs.md | 4.3 Collections |
| Dashboard: Media | 02-screen-specs.md | 4.4 Media |
| Dashboard: Menus | 02-screen-specs.md | 4.5 Menus |
| Dashboard: Enquiries | 02-screen-specs.md | 4.6 Enquiries |
| Dashboard: Bookings | 02-screen-specs.md | 4.7 Bookings |
| Dashboard: Newsletter | 02-screen-specs.md | 4.8 Newsletter |
| Dashboard: Chatbot | 02-screen-specs.md | 4.9 Chatbot |
| Dashboard: Messaging | 02-screen-specs.md | 4.10 Messaging |
| Dashboard: SEO | 02-screen-specs.md | 4.11 SEO |
| Dashboard: Settings | 02-screen-specs.md | 4.12 Settings |
| Dashboard: Users | 02-screen-specs.md | 4.13 Users |
| Dashboard: Billing | 02-screen-specs.md | 4.14 Billing |
| Dashboard: Support | 02-screen-specs.md | 4.15 Support |
| Dashboard: Activity | 02-screen-specs.md | 4.16 Activity |
| Field controls | 02-screen-specs.md | 5 |

## Models
| Area | File | Section |
| --- | --- | --- |
| Generator, datasource, extensions | 01-database-schema.md | 1. Generator, datasource, extensions |
| Enums | 01-database-schema.md | 2. Enums |
| Identity and access | 01-database-schema.md | 3. Identity and access |
| Clients, sites, domains, deployments | 01-database-schema.md | 4. Clients, sites, domains, deployments |
| Content | 01-database-schema.md | 5. Content |
| Engagement: forms, bookings, newsletter, chatbot, messaging | 01-database-schema.md | 6. Engagement: forms, bookings, newsletter, chatbot, messaging |
| Billing | 01-database-schema.md | 7. Billing |
| Products, support, operations | 01-database-schema.md | 8. Products, support, operations |
| SQL that Prisma cannot express | 01-database-schema.md | 9. SQL that Prisma cannot express |
| Key transactional rules | 01-database-schema.md | 10. Key transactional rules |
| Seed data | 01-database-schema.md | 11. Seed data |
