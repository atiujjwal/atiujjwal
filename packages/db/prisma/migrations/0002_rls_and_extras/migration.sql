-- SQL that Prisma cannot express (01-database-schema.md section 9).

-- Roles (DB-005). The password is set by db:migrate, never stored here (D-041).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_user') THEN
    CREATE ROLE app_user LOGIN NOBYPASSRLS;
  END IF;
END
$$;
GRANT USAGE ON SCHEMA public TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user;
-- Append-only tables for the app (SEC-025, CRD-004)
REVOKE UPDATE, DELETE ON audit_logs FROM app_user;
REVOKE UPDATE, DELETE ON credit_ledger_entries FROM app_user;

-- Request context helpers (DB-005)
CREATE OR REPLACE FUNCTION app_is_staff() RETURNS boolean LANGUAGE sql STABLE AS
$$ SELECT coalesce(current_setting('app.is_staff', true), 'false')::boolean $$;

CREATE OR REPLACE FUNCTION app_site_ids() RETURNS uuid[] LANGUAGE sql STABLE AS
$$ SELECT coalesce(nullif(current_setting('app.site_ids', true), ''), '{}')::uuid[] $$;

CREATE OR REPLACE FUNCTION app_client_id() RETURNS uuid LANGUAGE sql STABLE AS
$$ SELECT nullif(current_setting('app.client_id', true), '')::uuid $$;

-- Row Level Security policies (DB-005)
ALTER TABLE sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE sites FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON sites
  USING (app_is_staff() OR id = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR id = ANY (app_site_ids()));

ALTER TABLE site_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_memberships FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON site_memberships
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON site_settings
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE domains FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON domains
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE deployments ENABLE ROW LEVEL SECURITY;
ALTER TABLE deployments FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON deployments
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE provision_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE provision_steps FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON provision_steps
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE content_schemas ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_schemas FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON content_schemas
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE content_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_entries FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON content_entries
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE content_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_versions FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON content_versions
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE menus FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON menus
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE media ENABLE ROW LEVEL SECURITY;
ALTER TABLE media FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON media
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE media_usages ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_usages FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON media_usages
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE redirects ENABLE ROW LEVEL SECURITY;
ALTER TABLE redirects FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON redirects
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE forms FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON forms
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE enquiries FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON enquiries
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE enquiry_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE enquiry_notes FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON enquiry_notes
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE booking_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_services FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON booking_services
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE availability FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON availability
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE blackout_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE blackout_dates FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON blackout_dates
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON bookings
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscribers FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON subscribers
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON campaigns
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE campaign_sends ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_sends FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON campaign_sends
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE chatbot_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatbot_configs FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON chatbot_configs
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE knowledge_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_chunks FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON knowledge_chunks
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_conversations FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON chat_conversations
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON chat_messages
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE alert_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_rules FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON alert_rules
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE message_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_logs FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON message_logs
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE opt_outs ENABLE ROW LEVEL SECURITY;
ALTER TABLE opt_outs FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON opt_outs
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE subscription_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_sites FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON subscription_sites
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE message_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_templates FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON message_templates
  USING ("siteId" IS NULL OR app_is_staff() OR "siteId" = ANY (app_site_ids()))
  WITH CHECK (app_is_staff() OR "siteId" = ANY (app_site_ids()));

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON clients
  USING (app_is_staff() OR id = app_client_id())
  WITH CHECK (app_is_staff() OR id = app_client_id());

ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON contacts
  USING (app_is_staff() OR "clientId" = app_client_id())
  WITH CHECK (app_is_staff() OR "clientId" = app_client_id());

ALTER TABLE client_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_users FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON client_users
  USING (app_is_staff() OR "clientId" = app_client_id())
  WITH CHECK (app_is_staff() OR "clientId" = app_client_id());

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON subscriptions
  USING (app_is_staff() OR "clientId" = app_client_id())
  WITH CHECK (app_is_staff() OR "clientId" = app_client_id());

ALTER TABLE subscription_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_items FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON subscription_items
  USING (app_is_staff() OR "clientId" = app_client_id())
  WITH CHECK (app_is_staff() OR "clientId" = app_client_id());

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON invoices
  USING (app_is_staff() OR "clientId" = app_client_id())
  WITH CHECK (app_is_staff() OR "clientId" = app_client_id());

ALTER TABLE invoice_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_lines FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON invoice_lines
  USING (app_is_staff() OR "clientId" = app_client_id())
  WITH CHECK (app_is_staff() OR "clientId" = app_client_id());

ALTER TABLE credit_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_notes FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON credit_notes
  USING (app_is_staff() OR "clientId" = app_client_id())
  WITH CHECK (app_is_staff() OR "clientId" = app_client_id());

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON payments
  USING (app_is_staff() OR "clientId" = app_client_id())
  WITH CHECK (app_is_staff() OR "clientId" = app_client_id());

ALTER TABLE payment_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_allocations FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON payment_allocations
  USING (app_is_staff() OR "clientId" = app_client_id())
  WITH CHECK (app_is_staff() OR "clientId" = app_client_id());

ALTER TABLE credit_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_wallets FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON credit_wallets
  USING (app_is_staff() OR "clientId" = app_client_id())
  WITH CHECK (app_is_staff() OR "clientId" = app_client_id());

ALTER TABLE credit_ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_ledger_entries FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON credit_ledger_entries
  USING (app_is_staff() OR "clientId" = app_client_id())
  WITH CHECK (app_is_staff() OR "clientId" = app_client_id());

ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON support_tickets
  USING (app_is_staff() OR "clientId" = app_client_id())
  WITH CHECK (app_is_staff() OR "clientId" = app_client_id());

ALTER TABLE ticket_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_messages FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON ticket_messages
  USING (app_is_staff() OR "clientId" = app_client_id())
  WITH CHECK (app_is_staff() OR "clientId" = app_client_id());

ALTER TABLE product_licences ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_licences FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON product_licences
  USING (app_is_staff() OR "clientId" = app_client_id())
  WITH CHECK (app_is_staff() OR "clientId" = app_client_id());

ALTER TABLE staff_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_users FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON staff_users
  USING (app_is_staff())
  WITH CHECK (app_is_staff());

ALTER TABLE staff_site_scopes ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_site_scopes FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON staff_site_scopes
  USING (app_is_staff())
  WITH CHECK (app_is_staff());

ALTER TABLE plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON plans
  USING (app_is_staff())
  WITH CHECK (app_is_staff());

ALTER TABLE plan_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE plan_versions FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON plan_versions
  USING (app_is_staff())
  WITH CHECK (app_is_staff());

ALTER TABLE add_ons ENABLE ROW LEVEL SECURITY;
ALTER TABLE add_ons FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON add_ons
  USING (app_is_staff())
  WITH CHECK (app_is_staff());

ALTER TABLE credit_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_packs FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON credit_packs
  USING (app_is_staff())
  WITH CHECK (app_is_staff());

ALTER TABLE credit_weights ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_weights FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON credit_weights
  USING (app_is_staff())
  WITH CHECK (app_is_staff());

ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON settings
  USING (app_is_staff())
  WITH CHECK (app_is_staff());

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE products FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON products
  USING (app_is_staff())
  WITH CHECK (app_is_staff());

ALTER TABLE integration_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_keys FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON integration_keys
  USING (app_is_staff())
  WITH CHECK (app_is_staff());

ALTER TABLE usage_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_reports FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON usage_reports
  USING (app_is_staff())
  WITH CHECK (app_is_staff());

ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON jobs
  USING (app_is_staff())
  WITH CHECK (app_is_staff());

ALTER TABLE webhook_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_deliveries FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON webhook_deliveries
  USING (app_is_staff())
  WITH CHECK (app_is_staff());

ALTER TABLE industry_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE industry_presets FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON industry_presets
  USING (app_is_staff())
  WITH CHECK (app_is_staff());

ALTER TABLE invoice_series ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_series FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON invoice_series
  USING (app_is_staff())
  WITH CHECK (app_is_staff());

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON audit_logs
  USING (app_is_staff())
  WITH CHECK (app_is_staff());

-- Constraints and indexes (BKG-003, DB-011)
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
