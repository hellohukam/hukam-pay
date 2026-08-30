-- ============================================================
-- FIX: Add INSERT policy on profiles so client-side fallback
-- profile creation works when the trigger didn't fire.
-- Also add INSERT policy for service_role operations.
-- Run this in Supabase Dashboard > SQL Editor
-- ============================================================

-- Allow users to insert their own profile row
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
