-- ============================================================================
-- AL-YAQEEN CAR TRADING — Security Hardening Migration for Existing Supabase DB
-- ============================================================================
-- Run this in Supabase Dashboard -> SQL Editor on your live project:
--   1) First check existing users:
--      SELECT id, email, created_at FROM auth.users;
--   2) Promote ONLY your real admin email(s) BEFORE or WITH the policies below:
--      UPDATE auth.users
--      SET raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
--      WHERE email = 'YOUR_ADMIN_EMAIL@example.com';
--   3) Also disable open signups in:
--      Supabase Dashboard -> Authentication -> Sign In / Providers -> "Allow new users to sign up" = OFF
-- ============================================================================

-- Admin authorization helper (SECURITY INVOKER, reads server-signed app_metadata only)
CREATE OR REPLACE FUNCTION public.al_yaqeen_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'admin';
$$;

-- Replace permissive policies on al_yaqeen_cars
DROP POLICY IF EXISTS "al_yaqeen_cars_public_read" ON public.al_yaqeen_cars;
CREATE POLICY "al_yaqeen_cars_public_read"
  ON public.al_yaqeen_cars FOR SELECT TO anon, authenticated
  USING (is_visible = true OR (select public.al_yaqeen_is_admin()));

DROP POLICY IF EXISTS "al_yaqeen_cars_admin_insert" ON public.al_yaqeen_cars;
CREATE POLICY "al_yaqeen_cars_admin_insert"
  ON public.al_yaqeen_cars FOR INSERT TO authenticated
  WITH CHECK ((select public.al_yaqeen_is_admin()));

DROP POLICY IF EXISTS "al_yaqeen_cars_admin_update" ON public.al_yaqeen_cars;
CREATE POLICY "al_yaqeen_cars_admin_update"
  ON public.al_yaqeen_cars FOR UPDATE TO authenticated
  USING ((select public.al_yaqeen_is_admin()))
  WITH CHECK ((select public.al_yaqeen_is_admin()));

DROP POLICY IF EXISTS "al_yaqeen_cars_admin_delete" ON public.al_yaqeen_cars;
CREATE POLICY "al_yaqeen_cars_admin_delete"
  ON public.al_yaqeen_cars FOR DELETE TO authenticated
  USING ((select public.al_yaqeen_is_admin()));

-- Replace permissive policies on al_yaqeen_settings
DROP POLICY IF EXISTS "al_yaqeen_settings_admin_insert" ON public.al_yaqeen_settings;
CREATE POLICY "al_yaqeen_settings_admin_insert"
  ON public.al_yaqeen_settings FOR INSERT TO authenticated
  WITH CHECK ((select public.al_yaqeen_is_admin()));

DROP POLICY IF EXISTS "al_yaqeen_settings_admin_update" ON public.al_yaqeen_settings;
CREATE POLICY "al_yaqeen_settings_admin_update"
  ON public.al_yaqeen_settings FOR UPDATE TO authenticated
  USING ((select public.al_yaqeen_is_admin()))
  WITH CHECK ((select public.al_yaqeen_is_admin()));

-- Replace permissive policies on al_yaqeen_offers
DROP POLICY IF EXISTS "al_yaqeen_offers_public_read" ON public.al_yaqeen_offers;
CREATE POLICY "al_yaqeen_offers_public_read"
  ON public.al_yaqeen_offers FOR SELECT TO anon, authenticated
  USING (status = 'نشط' OR (select public.al_yaqeen_is_admin()));

DROP POLICY IF EXISTS "al_yaqeen_offers_admin_insert" ON public.al_yaqeen_offers;
CREATE POLICY "al_yaqeen_offers_admin_insert"
  ON public.al_yaqeen_offers FOR INSERT TO authenticated
  WITH CHECK ((select public.al_yaqeen_is_admin()));

DROP POLICY IF EXISTS "al_yaqeen_offers_admin_update" ON public.al_yaqeen_offers;
CREATE POLICY "al_yaqeen_offers_admin_update"
  ON public.al_yaqeen_offers FOR UPDATE TO authenticated
  USING ((select public.al_yaqeen_is_admin()))
  WITH CHECK ((select public.al_yaqeen_is_admin()));

DROP POLICY IF EXISTS "al_yaqeen_offers_admin_delete" ON public.al_yaqeen_offers;
CREATE POLICY "al_yaqeen_offers_admin_delete"
  ON public.al_yaqeen_offers FOR DELETE TO authenticated
  USING ((select public.al_yaqeen_is_admin()));

-- Tighten public quote insertion & admin-only quote reads/writes
DROP POLICY IF EXISTS "al_yaqeen_quotes_public_insert" ON public.al_yaqeen_quotes;
CREATE POLICY "al_yaqeen_quotes_public_insert"
  ON public.al_yaqeen_quotes FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'جديد'
    AND char_length(trim(customer_name)) BETWEEN 1 AND 120
    AND char_length(trim(car_name)) BETWEEN 1 AND 160
    AND char_length(trim(color_and_trim)) BETWEEN 1 AND 160
    AND char_length(trim(source)) BETWEEN 1 AND 80
    AND (customer_phone IS NULL OR char_length(customer_phone) <= 40)
    AND (notes IS NULL OR char_length(notes) <= 1000)
  );

DROP POLICY IF EXISTS "al_yaqeen_quotes_admin_select" ON public.al_yaqeen_quotes;
CREATE POLICY "al_yaqeen_quotes_admin_select"
  ON public.al_yaqeen_quotes FOR SELECT TO authenticated
  USING ((select public.al_yaqeen_is_admin()));

DROP POLICY IF EXISTS "al_yaqeen_quotes_admin_update" ON public.al_yaqeen_quotes;
CREATE POLICY "al_yaqeen_quotes_admin_update"
  ON public.al_yaqeen_quotes FOR UPDATE TO authenticated
  USING ((select public.al_yaqeen_is_admin()))
  WITH CHECK ((select public.al_yaqeen_is_admin()));

DROP POLICY IF EXISTS "al_yaqeen_quotes_admin_delete" ON public.al_yaqeen_quotes;
CREATE POLICY "al_yaqeen_quotes_admin_delete"
  ON public.al_yaqeen_quotes FOR DELETE TO authenticated
  USING ((select public.al_yaqeen_is_admin()));
