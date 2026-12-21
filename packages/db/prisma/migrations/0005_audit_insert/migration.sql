-- SEC-025, Q-026, D-066: audit_logs is staff only (RLS), so client contexts write their audit rows through
-- this function. It inserts one row and returns its id; it never reads or changes other rows.
-- Outside a staff context the row must belong to the caller's own client and be a CLIENT_USER row.
-- The staff flag is set inside the body (a SET clause for app.is_staff needs a superuser) and the previous
-- value is put back before returning, as in app_queue_lag_seconds().
CREATE FUNCTION insert_audit_log(
  p_actor_type "ActorType",
  p_actor_id text,
  p_impersonated_by uuid,
  p_client_id uuid,
  p_site_id uuid,
  p_action text,
  p_entity_type text,
  p_entity_id text,
  p_before jsonb,
  p_after jsonb,
  p_ip text,
  p_request_id text
) RETURNS bigint
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  previous text := coalesce(current_setting('app.is_staff', true), '');
  new_id bigint;
BEGIN
  IF NOT app_is_staff() THEN
    IF p_actor_type <> 'CLIENT_USER' OR p_client_id IS NULL OR p_client_id IS DISTINCT FROM app_client_id() THEN
      RAISE EXCEPTION 'audit row does not belong to the caller' USING ERRCODE = '42501';
    END IF;
  END IF;
  PERFORM set_config('app.is_staff', 'true', true);
  INSERT INTO audit_logs ("actorType", "actorId", "impersonatedBy", "clientId", "siteId", action,
                          "entityType", "entityId", before, after, ip, "requestId")
  VALUES (p_actor_type, p_actor_id, p_impersonated_by, p_client_id, p_site_id, p_action,
          p_entity_type, p_entity_id, p_before, p_after, p_ip, p_request_id)
  RETURNING id INTO new_id;
  PERFORM set_config('app.is_staff', previous, true);
  RETURN new_id;
END
$$;

REVOKE ALL ON FUNCTION insert_audit_log(
  "ActorType", text, uuid, uuid, uuid, text, text, text, jsonb, jsonb, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION insert_audit_log(
  "ActorType", text, uuid, uuid, uuid, text, text, text, jsonb, jsonb, text, text) TO app_user;
-- Supabase grants new functions to its API roles by default.
DO $$
DECLARE api_role text;
BEGIN
  FOR api_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION insert_audit_log(
      "ActorType", text, uuid, uuid, uuid, text, text, text, jsonb, jsonb, text, text) FROM %I', api_role);
  END LOOP;
END $$;
