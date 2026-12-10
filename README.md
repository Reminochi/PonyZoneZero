# Pony Zone Zero

Pony Zone Zero is a browser game made for a Foundations of Programming course. Choose a featured pony, collect characters through Signal Search, and earn more tickets by playing Memory Match.

## Run locally

Use Node.js 22.12 or later and run these commands from the project folder.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. The following commands verify the pull rules and preview the production build.

```sh
npm test
npm run build
npm run preview
```

## How to play

1. **Signal Search.** Use the arrows to choose an SSS target. Open the three-dot menu, pick two different boosted S ponies, and choose **Confirm**. A new profile starts with ten tickets. Each pull costs one ticket. If you have enough Polychromes to cover the missing tapes, the banner asks you to confirm the cost before starting the pull.
2. **Reveal.** An ordinary pull awards an A pony. A card event always contains at least one SSS card. Open the cards in either order to reveal the reward. Use **Continue** to move through each reward in order. In a ten-pull batch, **Skip** jumps to the next card event or shows the results grid when all card events have been revealed. **Confirm** returns to the banner after a single card or the full grid.
3. **Collection.** The first copy unlocks an entry. Duplicates increase its copy count. Filter by rank or collection status, and use the arrows to page through the roster. Select an active filter again to clear it.
4. **Bangboo Memory Match and Exchange.** Open Shop, pick Polychromes, and choose **Start**. Match the six card emblems to earn 2,400 Polychromes. Pick Encrypted Master Tape to return to Exchange. Use the slider to choose how many tapes to buy at 160 Polychromes each, then choose **Buy**.

| Card pair | Reward | Next card event |
| --- | --- | --- |
| SSS + SSS | One copy of the selected SSS pony | Standard event odds |
| SSS + S, in either order | One copy of the S pony on the card | Guaranteed SSS pair |

Without an active SSS guarantee, the two outcomes each have a 50% chance. The card event starts at a 0.6% chance per pull, increases from pull 75, and is guaranteed on pull 90. Every card event resets that counter. Both the counter and the SSS guarantee carry across banner changes.

Open **Details** for banner rules, next-pull odds, and each character’s attribute and specialty. The **Pull History** section lists completed pulls with the reward, rank, selected SSS target, and time. Confirming the results records one entry per pull. Older pulls that were completed before the history feature are unavailable.

## Project structure

| File | Responsibility |
| --- | --- |
| `src/characters.js` | Pony IDs, names, rank pools, attributes, and specialties |
| `src/character-art.js` | Artwork lookup by pony ID |
| `src/pulls.js` | Event odds, pair outcomes, and sequential batch resolution |
| `src/profile.js` | IndexedDB transactions for balances, copies, pending reveals, and pull history |
| `src/banner-storage.js` | Banner choices saved in localStorage |
| `src/memory-match.js` | Shuffled board, pair matching, and the round reward |

The game uses HTML, CSS, vanilla JavaScript, and Vite. Progress is saved in the current browser. Reloading during a pull resumes the current reveal, including any open cards. A Memory Match board starts fresh after a reload, and completed payouts stay in the wallet.

The playable roster contains five SSS targets, 31 S ponies, and 15 A ponies. All five SSS targets have a portrait and splash illustration.

Attributes and specialties use the [ZZZ 3.4 agent list](https://timesaver.gg/blog/zzz-characters-list) and the [official 3.4 update notes](https://zenless.hoyoverse.com/en-us/news/167559).

## Artwork

The build loads artwork from `src/assets`. Local working copies of reference images and source artwork can be kept in `Images-refernces` and `Characters`.

| Folder | Contents |
| --- | --- |
| `src/assets/scenes` | Signal Search, menu, and card event backgrounds |
| `src/assets/ui` | Polychrome and ticket sprites and the Exchange purchase panel |
| `src/assets/fonts` | Montserrat files under the [SIL Open Font License](public/licenses/montserrat-OFL.txt) |
| `src/assets/characters` | One folder per pony ID from the roster |

Add a character’s art in its ID folder with lowercase filenames. A portrait goes in `portrait.png`, and an optional reward illustration goes in `splash.png`. A transparent `portrait-cutout.png` takes priority over `portrait.png` on the banner and cards. The game also supports WebP, AVIF, JPG, and JPEG. Restart the dev server if a newly added file does not appear.

See the [game design document](Pony%20Zone%20Zero%20-%20Game%20Design%20Document.docx) for the design and economy.
