# dusk: calorie and macro tracker

A mobile-first tracker for a few friends. You type "2 roti, dal, 150g paneer" and get editable rows with calories and macros. No AI, no paid services, hosted on GitHub Pages.

Live: https://rajkhairnaarr.github.io/calorie-app/

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173/calorie-app/. `npm test`, `npm run lint` and `npm run build` check it.

With no Supabase variables the app runs in **local mode**: no sign-in, and data stays in that browser. Local data is not copied to an account later.

## Add accounts (Supabase)

1. Create a project at supabase.com.
2. In the SQL editor, run `supabase/migrations/001_init.sql`, then `supabase/seed.sql`.
3. Authentication settings: turn **off** "Confirm email", and set the site URL to the live URL above.
4. In this GitHub repo: Settings → Secrets and variables → Actions → **Variables**. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the anon or publishable key, never the service-role key).
5. Run the deploy again: `gh workflow run deploy`.
6. **Google sign-in:** in Google Cloud Console, create an OAuth client (type: Web application) with the redirect URI shown on Supabase's Google provider page (`https://<project>.supabase.co/auth/v1/callback`). Paste its client ID and secret into Supabase under Authentication → Providers → Google. Under Authentication → URL configuration, add `https://rajkhairnaarr.github.io/calorie-app/` and `http://localhost:5173/calorie-app/` to the redirect URLs. The secret stays in Supabase, never in this repo.
7. Once your friends have signed up, **turn sign-ups off**. With no email confirmation, anyone with the link can otherwise make an account.

For local development against the project, copy `.env.example` to `.env.local` and fill it in.

Every table has row level security, so each person only sees their own rows. Seeded foods are read-only.

## Food data

Foods come from `scripts/seed/foods.csv`. Each row names its source (INDB, IFCT 2017, USDA SR Legacy) or is marked `estimate`.

To change the list, edit the CSV and run `npm run seed`. That rewrites `src/data/foods.json` and `supabase/seed.sql`; commit both, and run `seed.sql` again in Supabase. The command needs the source files in `data/raw/` (not in git):

| Path | From |
|---|---|
| `data/raw/indb/INDB.xlsx` | github.com/lindsayjaacks/Indian-Nutrient-Databank-INDB- |
| `data/raw/ifct/x/package/index.csv` | npm `@ifct2017/compositions` 2.0.9, unpacked |
| `data/raw/usda/sr_legacy.zip` | fdc.nal.usda.gov, SR Legacy CSV |

USDA data is CC0. INDB publishes no licence, and IFCT 2017 belongs to the National Institute of Nutrition.

## Test the database rules

With Docker running:

```bash
bash supabase/tests/run.sh
```

It starts a throwaway Postgres, applies the migration and seed, and checks that one user cannot read or write another's rows.

## Deploy

Every push to `main` tests, builds and publishes to GitHub Pages (`.github/workflows/deploy.yml`).

## Credits

Paintings: National Gallery of Art, open access. Font: Familjen Grotesk.
