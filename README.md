# Star-crossed: Romeo and Juliet quote quiz

A private web app that helps a GCSE student learn key Romeo and Juliet quotes by heart, and shows a parent how
it's going. It follows the rules of the
[Romeo and Juliet quote quiz skill](https://github.com/robkersey/gcse-romeo-and-juliet-quotes), with a database in
place of the pasted progress code.

Next.js on Vercel, Supabase for sign-in and data, Claude for marking answers about a quote's effect.

## Environment variables

| Variable | What |
|---|---|
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | From the Supabase project |
| `SUPABASE_SECRET_KEY` | Supabase > Project Settings > API keys > Secret keys. Server only |
| `ANTHROPIC_API_KEY` | Marks "effect" answers, and techniques the quote bank doesn't list |
| `SIGNUP_CODE` | Needed to create a parent account. Make it long. Remove it to close sign-ups |
| `AI_MODEL` | Optional. Defaults to `claude-sonnet-5-6` |

After changing one in Vercel, redeploy.

## First use

1. Open `/setup`, enter the setup code and create your parent account.
2. Add your child: first name, username and password. They don't need an email address.
3. They sign in at `/login`. You see their progress at `/parent`.

There is no password-reset email. A parent changes a child's password in the app; a parent's own password is changed in
Supabase > Authentication > Users.

## Rules

- **Stages:** 1 multiple choice, 2 fill the gaps, 3 write the quote, 4 quote, speaker, technique and effect.
- Right with no help moves up; right with a hint or second try stays; wrong twice moves down.
- **Known by heart:** a clean stage 4 answer on three different dates. Reviews follow after 7, 14, then every 30 days.
  Missing a due review sends the quote back to stage 3.
- **Wording:** every word, in order. Misspellings are forgiven, but a different real word ("touches" for "torches") is not.
- "Right first time" figures leave out second tries. The session score includes them, as in the skill.
- Days are UK dates.

If Claude can't be reached, nothing is counted and the student can send the answer again.

## Adding quotes

Edit `src/content/quotes.ts` (instructions at the top), then run `npm run wordlist && npm test`. Never renumber ids.

## Development

```bash
npm install
cp .env.example .env.local
npm run dev
npm test && npm run typecheck && npm run lint
```

Database schema: `supabase/migrations/`. The tables are reachable only with the secret key. Every route checks who is
signed in, and a parent can see only the students they added.
