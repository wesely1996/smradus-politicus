# Smradus Politicus
### A Field Guide to the Monsters in Power

A satirical roguelike deckbuilder. Vampires sit on the voter roll, werewolves change party at full moon, and something with three heads is running for office again. You are a student with ten cards.

Every politician in the game is an invented monster. A few scenes are not satire: they are about things that happened, they are silent, and their sources are in [docs/SOURCES.md](docs/SOURCES.md).

## Play it locally

```
npm install
npm run dev
```

`npm run build` writes a static site to `dist/` that runs from any web host. Runs are saved in the browser after every move.

## How a run goes

Travel across Serbia, then Belgrade, then win three matches on election night. Win card battles to gain supporters, donations and new cards. Refuse the offers in brown envelopes, or don't: corruption cards are strong, and the bill arrives later.

## Working on it

| Command | What it does |
|---|---|
| `npm test` | Rules, run logic and translation completeness |
| `npm run sim -- 150 clean 0` | A bot plays 150 runs and prints win rates (`clean` or `greedy`, then mutation level) |
| `node scripts/playthrough.cjs 3` | Clicks through whole runs in a browser (needs Playwright and `npm run dev -- --port 5199`) |

- `src/engine` has the battle rules and the enemy AI, with no interface code.
- `src/content` has cards, enemies, events and maps as plain data.
- `src/run.ts` is everything between battles.
- `src/ui` draws it.

**Add a language:** copy `src/i18n/en.ts`, `en.cards.ts` and `en.story.ts`, translate the text, and add the locale to `LOCALES` in `src/i18n/index.ts`. The tests report anything missing.

**Add or replace art:** put a picture named after the card id in `src/art/cards/`. A card without one gets a drawn placeholder. [docs/ART_PROMPTS.md](docs/ART_PROMPTS.md) has the prompts for whole sheets, and `scripts/slice-art.py` cuts them up.
