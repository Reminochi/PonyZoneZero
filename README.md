# Pony Zone Zero

Collect 51 ponies across three ranks, choose who appears on your banner, and play five Arcade minigames. Pony Zone Zero is a browser game inspired by Zenless Zone Zero and built for a Foundations of Programming course.

![The Hollow Harmony banner showing Miyabi, the boosted S-Rank ponies, and the Signal Search buttons](docs/screenshots/signal-search.jpg)

## Run locally

From the project folder, run the following with Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Use `npm test` to run the tests. To check the production build locally, run `npm run build` followed by `npm run preview`.

### Class demo

Add `?demo=1` to the game URL. With Vite's default port, open [Demo mode](http://localhost:5173/?demo=1).

A fresh demo save starts with 100 Tapes and 2,400 Polychromes. The first pull opens a guaranteed SSS card event for the featured pony. Use **Demo Tools** on the banner to add another 100 Tapes and 2,400 Polychromes or guarantee an SSS on the next pull. The demo has its own balances, collection, pull history, and banner selections. Use the regular game URL to open your regular save.

## Signal Search

1. Use the banner arrows to choose your featured SSS pony. Open the three-dot menu and select two different S-Rank ponies to boost.
2. Choose **Single Signal Search** or **10 Signal Searches**. A fresh profile starts with 10 Encrypted Master Tapes, and each pull costs one tape. If your tape balance is short, you can confirm payment of 160 Polychromes per missing tape.
3. Open both cards when a card event appears. Use **Continue** to reveal the next reward and **Confirm** on the results screen to return to the banner.

**Skip** on the opening animation goes straight to the first reveal. In a ten-pull batch, **Skip** on a reward splash jumps to the next card event or the results once all card events have been revealed.

### Card events and guarantees

Each pull awards an A-Rank pony or triggers a card event. The event chance is **0.6%** through pull 74, rises to **6.6%** on pull 75, then increases by 6 percentage points per pull until the guaranteed event on pull **90**. Each event resets the counter.

| Card pair | Reward | Next card event |
| --- | --- | --- |
| SSS + SSS | One copy of the featured SSS pony | Standard odds |
| SSS + S | One copy of the S pony on the card | Guaranteed SSS pair |

The two pairs are equally likely at standard odds. The two boosted S ponies share 75% of the S-card pool equally. The event counter and SSS guarantee carry over when you change the featured pony.

### Collection and pull history

The roster has five SSS, 31 S, and 15 A ponies. The first copy unlocks a collection card, and duplicates add to its copy count. Filter by rank or ownership, and select an obtained pony’s card to open its splash art.

Open **Details** to see the current banner odds and the roster’s attributes and specialties. **Details → Pull History** records the pony, rank, SSS target, and time for each pull after you confirm the results.

## Arcade

Open **Arcade** from the banner to choose a minigame. All payouts go to the shared Polychrome wallet. Open **Exchange** from the Arcade or **Shop** from the banner to buy tapes for 160 Polychromes each.

![The Arcade menu with all five minigames and a shortcut to Exchange](docs/screenshots/arcade.jpg)

| Minigame | How to play | Polychromes |
| --- | --- | --- |
| **Bangboo Memory Match** | Flip cards and match all six pairs. | 2,400 for clearing the board |
| **Prize Roulette** | Spin a 3×4 board with twelve weighted prizes. Each tile shows its odds. | 100 per spin, prizes from 0 to 1,500 |
| **Basket Catch** | Move with the arrow keys, A/D, the mouse, or touch. Catch prizes and dodge hazards in a 30-second round with three lives. | 10 per Polychrome and 50 per Strange Gem, paid at the end of the round |
| **Minesweeper** | Clear every safe tile. Right-click, press F, or use **Flag mode** to place flags. | 400 for 5×5 or 1,000 for 8×8 |
| **Tic-Tac-Toe** | Play X against the computer. Hard uses minimax. | Easy pays 20 for a win or 5 for a draw. Medium pays 50 or 10. Hard pays 20 for a draw. |

## Audio and saves

Enable **Sound** in the banner’s top bar for music and sound effects. The setting starts off and is saved in your browser.

Your wallet, collection, pull history, Basket Catch record, and Tic-Tac-Toe results are stored in the current browser. Reloading during a Signal Search preserves the current reveal, including any cards you’ve opened. Arcade payouts and the last roulette result persist after reloads.

## Project structure

The game uses HTML, CSS, vanilla JavaScript, and Vite.

| File or folder | What it contains |
| --- | --- |
| [`index.html`](index.html) and [`src/main.js`](src/main.js) | Screens, menu navigation, and initialization |
| [`src/pulls.js`](src/pulls.js) | Pull odds, card pairs, and ten-pull resolution |
| [`src/profile.js`](src/profile.js) | IndexedDB transactions for balances, collections, rewards, and pull history |
| [`src/characters.js`](src/characters.js) | Character roster, ranks, attributes, and specialties |
| [`src/assets/`](src/assets/) | Character art, backgrounds, interface sprites, sounds, and fonts |
| [`src/assets/bangboo/`](src/assets/bangboo/) | Bangboo portraits for Memory Match |
| [`test/`](test/) | Tests for pull guarantees, roulette odds, Minesweeper rules, and Tic-Tac-Toe |

Character art goes in `src/assets/characters/<id>/`. Use `portrait.png` and `splash.png`, or add a transparent `portrait-cutout.png` to give it priority over the default portrait. The artwork loader also supports WebP, AVIF, JPG, and JPEG.

Montserrat is distributed under the [SIL Open Font License](public/licenses/montserrat-OFL.txt).

Character attributes and specialties reference the [ZZZ 3.4 agent list](https://timesaver.gg/blog/zzz-characters-list) and [official 3.4 update notes](https://zenless.hoyoverse.com/en-us/news/167559).

Read the [game design document](Pony%20Zone%20Zero%20-%20Game%20Design%20Document.docx) for the project’s design notes.
