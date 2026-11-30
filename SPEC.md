# calorie-app: spec

A mobile-first calorie and macro tracker web app for me and a few friends, hosted free on GitHub Pages.
No AI, no paid APIs.

## Features
1. **Onboarding:** name, sex, age, height, weight, activity level, goal (lose/maintain/gain), rate (kg/week). Computes and saves targets.
   - Mifflin-St Jeor BMR × activity factor (1.2, 1.375, 1.55, 1.725, 1.9).
   - Goal adjustment: rate × 7700 / 7 kcal per day.
   - Floors: 1500 kcal men, 1200 women. Deficit capped at 25% of TDEE, rate at 1% of body weight per week.
   - Protein 1.8 g/kg when losing, 1.6 otherwise. Fat 25% of calories, minimum 0.6 g/kg. Carbs the remainder.
2. **Log tab:** one text box. "2 roti, dal, 150g paneer" becomes editable item rows (name, grams, kcal, P/C/F). Not a notes app. Tap a row to edit grams or swap the food.
3. **Corrections (rules, no LLM):** "300g not 400g", "make rice 300g", "skip X", "it was brown rice", "half of that". Resolve target by food name, then old value, then most recent; tap buttons if ambiguous. Every change shows a diff toast with Undo. Unparsed phrases go to `parse_misses`.
4. **Parser:** split on commas, "and", "+", "&". Read quantity and unit, keep prep words like "ghee", match the food, convert to grams.
5. **Food resolution ladder:** alias/exact → fuzzy (in-browser) → close matches as chips → "Add food" row → default serving as an editable chip. Example: roti = 40 g, about 112–120 kcal.
6. **Food data:** `foods` + `food_aliases`, seeded by an extendable script from INDB, IFCT 2017 and USDA FoodData Central (CC0). About 300 common Indian foods first.
7. **Stats:** today's calories and macros against targets, 7 and 30 day calorie graph (Recharts), weight log graph.
8. **Tables:** profiles, targets, foods, food_aliases, log_entries, log_items, edit_events, weight_logs, parse_misses. Macros copied onto log rows; `local_date` per entry.

## Design
Follow `design/` exactly (`Dusk v3.dc.html` is the current direction): layout, spacing, colors, type, components. Mobile first at 390px, 44px minimum tap targets.

## Hierarchy rules (research, 2026-11-30)
From NN/g's visual hierarchy article and Microsoft's HAX guidelines, plus practitioner posts on AI products. The design files win on any conflict.
- Each screen reads context → one big thing → detail, with one primary action. At most 2 large elements.
- Three text contrasts only (ink, ink2, ink3). Never colour alone: above plan = hatch + marker + words.
- Tight spacing inside a group, wider between groups.
- Show what was understood: name, portion, grams on every parsed row. Unmatched text is shown, never silently dropped.
- Mark doubt only where it exists ("guessed" on assumed portions or fuzzy matches). No confidence scores.
- Correct in one tap: edit on the row, Undo on the toast, choice buttons when unsure.
- Say what the box can do (placeholder examples, hint after a miss) and how targets were computed.
- Squint test: blur each screen; the headline and primary action must still stand out.
Sources: https://www.nngroup.com/articles/visual-hierarchy-ux-definition/ · https://www.microsoft.com/en-us/haxtoolkit/library/

## Deploy
`.github/workflows/deploy.yml`: on push to main, `npm ci`, `npm test`, `npm run build`, upload `dist`, deploy Pages.
Permissions: contents read, pages write, id-token write. Supabase values from repo variables.

## Phases
1 scaffold + deploy · 2 tokens + layout shell · 3 onboarding + target math (tests) · 4 parser (40+ tests) · 5 foods, aliases, seed · 6 log screen, corrections, Undo · 7 stats + graphs · 8 auth, RLS, polish, PWA · README.
