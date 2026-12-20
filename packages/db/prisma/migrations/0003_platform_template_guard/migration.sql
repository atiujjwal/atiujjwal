-- DB-005, SEC-011: platform templates (siteId NULL) are readable by every context, but only staff may
-- change or delete them. Differs from 01 section 9 (D-043).
CREATE POLICY platform_rows_update ON message_templates AS RESTRICTIVE FOR UPDATE
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()));

CREATE POLICY platform_rows_delete ON message_templates AS RESTRICTIVE FOR DELETE
  USING (app_is_staff() OR "siteId" = ANY (app_site_ids()));

-- DB-005, T-P0-08: after a transaction-local set_config the setting reads as '' on that connection,
-- and ''::boolean is an error. No context must mean "not staff". Differs from 01 section 9 (D-047).
CREATE OR REPLACE FUNCTION app_is_staff() RETURNS boolean LANGUAGE sql STABLE AS
$$ SELECT coalesce(nullif(current_setting('app.is_staff', true), ''), 'false')::boolean $$;
