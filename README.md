# JaryqOff — power, water and heating cuts in Bishkek

**Live app:** https://final-exam-nazarov.vercel.app  
**GitHub:** https://github.com/Delson228/final-exam-nazarov

## My card

| | |
|---|---|
| Student | Rakhimzhan Nazarov (No 3) |
| Project | 3. JaryqOff |
| Theme | Minimal Light: white, blue |
| City / variant | Bishkek districts: Leninsky, Oktyabrsky, Pervomaisky, Sverdlovsky |
| Special rule | Button **Fixed** saves and shows the time the outage was fixed |

## Business rules (in `logic.js`)

- A report has a district, a type (Electricity, Water, Heating) and the hours without it.
- If the hours are more than 4, the report is **Urgent** (red). Otherwise it is **Normal**.
- A Heating cut is always **Urgent**, even if it was short.
- Hours below 0 show an error and nothing is saved.
- Total hours lost per district are shown, the worst district first.
- Special rule: each report has a **Fixed** button. When you press it, the current time is saved in `fixed_at` and shown as "Fixed 17.12.2026 14:05".

Test the rules: `node test.js`

## Database

Supabase table `outages` (district, type, hours, fixed_at, created_at). RLS is on, with policies for select, insert and update for anon. SQL is in `supabase.sql`. Only the publishable (anon) key is in the code.

## Files

- `index.html` page, `style.css` design, `app.js` page code + Supabase, `logic.js` business rules, `test.js` rule tests.

## AI log

1. Prompt: "Build JaryqOff: form with Bishkek district, type and hours, Urgent if more than 4 hours or Heating, totals per district, Supabase."
2. Prompt: "Write the Supabase SQL for table outages with RLS policies for select, insert and update."
3. Prompt: "Add a Fixed button that saves the time it was fixed and shows it."
- AI mistake: TODO (write the real mistake you saw)
