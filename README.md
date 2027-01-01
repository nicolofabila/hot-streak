# Fumble Cup

An original 8-bit mascot racing and betting game for 2 to 9 players, each on their own phone or computer. Bots can fill empty seats.
It plays in the style of the board game Hot Streak, with its own name, characters, art and wording.

## Put it on Vercel

1. In Vercel, choose **Add New > Project** and import this repository. The default settings are fine.
2. In the project, open **Storage**, add **Upstash for Redis** from the Marketplace and connect it to the project.
   This sets `KV_REST_API_URL` and `KV_REST_API_TOKEN` (`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` also work, with any prefix).
3. **Redeploy**, so the site picks up those settings.

Without the database the site loads, but creating a room shows a message asking for it.

## Run it locally

    npm install
    npm run dev

Rooms are kept in memory locally, so no database is needed. `npm test` checks the rules.

## Change the rules

The numbers are at the top of `lib/engine.ts`: `TICKETS` and `BOLD_LOSS` (payouts), `START`, `FINISH` and `FOLD` and `STARS` (the track),
`starters` and `otherCards` (which cards exist) and `PROPS` (the side bets). Side bet prices are worked out by simulating each race.

## How it works

- `lib/engine.ts`: all the rules, bots and scoring, with no I/O.
- `lib/store.ts`: saves rooms to Redis. Each save checks the version, so simultaneous taps cannot overwrite each other. Rooms expire after 6 hours without a change.
- `app/api/rooms`: the server. It runs the whole race once every card is in, and every screen plays it back from the same start time.
- `components`: the screens. Each one asks for updates once a second while visible; those requests also play bot turns and expired timers.
- `tools`: the scripts that draw the mascots, player characters and reactions. Run `smooth.py` last.

Font: Jersey 10, under the licence in `public/fonts`.
