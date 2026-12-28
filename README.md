# AK Cricket Arena — Starter Website

This is a public cricket community starter with:
- Email/password registration and login
- New profiles start at **0 Quiz Points**
- A separate admin role
- Admin-only point adjustments through a protected database function
- An audit ledger for every point adjustment
- Responsive user and admin dashboards

**Important:** Quiz Points are non-transferable, non-redeemable, have no cash value and cannot be withdrawn. This starter does not include betting, wagering, order matching, odds, deposits, payouts or cash-out.

## 1. Requirements
- Node.js 20+
- A Supabase project

## 2. Create the database
1. Open your Supabase project.
2. Go to **SQL Editor**.
3. Open `supabase/schema.sql`, copy all SQL and run it.
4. In Supabase Authentication settings, configure your site URL and email confirmation as appropriate.

## 3. Configure the website
1. Copy `.env.example` to `.env`.
2. Put your Supabase **Project URL** in `VITE_SUPABASE_URL`.
3. Put your Supabase **anon/public key** in `VITE_SUPABASE_ANON_KEY`.
4. Never put the Supabase `service_role` key in this frontend or share it with users.

## 4. Create your first admin securely
1. Register your own account through the website.
2. In Supabase SQL Editor, run this command after replacing the email with your own verified admin email:

```sql
update public.profiles
set role = 'admin'
where email = 'YOUR-ADMIN-EMAIL';
```

3. Sign out and sign in again. Your account will show the Super Admin Panel.

Do not make admin role selection available on the public registration form. Only promote trusted accounts manually from the Supabase dashboard/SQL editor.

## 5. Run locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite.

## 6. Publish
Deploy the project to a hosting provider such as Vercel. Add the two VITE environment variables in the hosting dashboard and set the Supabase Auth Site URL to your published domain.

## Security notes
- Database Row Level Security is enabled.
- Admin point changes are performed by a database function that checks the caller's role.
- Every admin adjustment is written to `point_ledger`.
- The frontend uses only the Supabase anon key. Never expose service-role credentials.
- Before public launch, add rate limiting/CAPTCHA, privacy policy, terms, monitoring, backups and an independent security review.
