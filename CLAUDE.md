# calorie-app

Mobile-first calorie and macro tracker for a few friends. Free on GitHub Pages. See SPEC.md.

## Stack (fixed)
Vite + React + TypeScript, Tailwind, Recharts, Supabase (Postgres, Auth, RLS), Vitest, PWA manifest.
NOT Next.js. Static hosting only.

## Commands
- `npm run dev`
- `npm test`
- `npm run lint`
- `npm run build`

## Rules
- No AI in the app. No paid APIs.
- Vite `base: '/calorie-app/'`. Use `import.meta.env.BASE_URL` for paths, or a hash router.
- The repo is public. Never commit secrets. Never use the Supabase service-role key.
- RLS on every table, policies of the form `user_id = auth.uid()`.
- Supabase URL and anon key come from `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.
- Copy macro values onto log rows so history never changes. Store `local_date` per entry.
- Follow the design files in `design/` exactly. Tokens live in the Tailwind config.
- Follow "Hierarchy rules" in SPEC.md. RLS exception: seeded foods (`user_id` null) are read-only to signed-in users.
- Mobile first at 390px. Tap targets at least 44px.
- Commit, push and confirm the deploy is green after each phase.

## Agents
Use the scout agent for searching and the checker agent after every phase.
