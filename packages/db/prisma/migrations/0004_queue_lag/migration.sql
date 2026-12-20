-- OPS-002, D-052: jobs has RLS (staff only), so the health check reads the queue lag through this
-- function. It returns one number and no rows. Times are stored in UTC.
-- The staff flag is set inside the body: a SET clause for app.is_staff needs a superuser, which the
-- owner role on Supabase is not. The previous value is put back before returning.
CREATE FUNCTION app_queue_lag_seconds() RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  previous text := coalesce(current_setting('app.is_staff', true), '');
  lag integer;
BEGIN
  PERFORM set_config('app.is_staff', 'true', true);
  SELECT coalesce(floor(extract(epoch FROM ((now() AT TIME ZONE 'utc') - min("runAt")))), 0)::integer
    INTO lag
    FROM jobs
    WHERE status = 'QUEUED' AND "runAt" <= (now() AT TIME ZONE 'utc');
  PERFORM set_config('app.is_staff', previous, true);
  RETURN lag;
END
$$;

REVOKE ALL ON FUNCTION app_queue_lag_seconds() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app_queue_lag_seconds() TO app_user;
-- Supabase grants new functions to its API roles by default.
DO $$
DECLARE api_role text;
BEGIN
  FOR api_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION app_queue_lag_seconds() FROM %I', api_role);
  END LOOP;
END $$;
