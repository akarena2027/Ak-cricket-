# AK Cricket Arena

## Deploy
- Vercel framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Add environment variables in Vercel:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`

Use only the Supabase publishable/anon key in the browser. Never use the `service_role` or secret key.

## Database
The SQL schema is in `supabase/schema.sql`. Before running it, inspect the existing public tables. `CREATE TABLE IF NOT EXISTS` does not add missing columns to an already existing table. Do not blindly rerun this file over an existing database; migrate missing columns/policies carefully.

Quiz points are non-transferable, non-redeemable and have no cash value.
