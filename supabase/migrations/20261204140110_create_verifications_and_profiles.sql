/*
# TruthLens initial schema: profiles and verifications

1. Purpose
- TruthLens lets signed-in users submit text (claims, articles, posts) or image URLs for AI-assisted credibility analysis. Each analysis is saved as a "verification" so users can review their history.

2. New Tables
- `profiles`: one row per user, created automatically when a user signs up.
  - `id` (uuid, matches auth.users id)
  - `display_name` (text, optional)
  - `created_at` (timestamp)
- `verifications`: one row per submitted analysis.
  - `id` (uuid, primary key)
  - `user_id` (uuid, owner, defaults to the authenticated user)
  - `content_type` (text: 'text' | 'image')
  - `source_url` (text, optional link to the original content)
  - `content_preview` (text, short preview of the submitted content)
  - `content_full` (text, full submitted text or image URL)
  - `verdict` (text: 'verified' | 'questionable' | 'misleading' | 'unverified')
  - `credibility_score` (integer 0-100)
  - `summary` (text, plain-language explanation)
  - `signals` (jsonb, array of scored signals with labels, scores, and notes)
  - `created_at` (timestamp)

3. Security
- Enable RLS on both tables.
- `profiles`: users can read and update only their own profile. The row is auto-created at signup by a database trigger (SECURITY DEFINER) that copies the user metadata name. EXECUTE on the trigger function is restricted to the owner of the function operation (it only fires on auth.users inserts, which are done by the auth service).
- `verifications`: authenticated users can create, read, update and delete only their own rows. `user_id` defaults to `auth.uid()` so inserts can omit it.
- Grants: SELECT/INSERT/UPDATE/DELETE on `verifications` and SELECT/UPDATE on `profiles` to `authenticated` only.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  content_type text NOT NULL CHECK (content_type IN ('text', 'image')),
  source_url text,
  content_preview text NOT NULL,
  content_full text NOT NULL,
  verdict text NOT NULL DEFAULT 'unverified' CHECK (verdict IN ('verified', 'questionable', 'misleading', 'unverified')),
  credibility_score integer NOT NULL DEFAULT 0 CHECK (credibility_score >= 0 AND credibility_score <= 100),
  summary text NOT NULL DEFAULT '',
  signals jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS verifications_user_created_idx ON verifications (user_id, created_at DESC);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE verifications ENABLE ROW LEVEL SECURITY;

GRANT SELECT, UPDATE ON profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON verifications TO authenticated;

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile"
ON profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can view own verifications" ON verifications;
CREATE POLICY "Users can view own verifications"
ON verifications FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own verifications" ON verifications;
CREATE POLICY "Users can create own verifications"
ON verifications FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own verifications" ON verifications;
CREATE POLICY "Users can update own verifications"
ON verifications FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own verifications" ON verifications;
CREATE POLICY "Users can delete own verifications"
ON verifications FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data ->> 'display_name', NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1)))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;
