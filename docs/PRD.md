# Snack Picker — Product Requirements Document

- **Designer:** Arthur
- **Product lead:** Robert Hoekstra
- **Status:** Draft v0.6 (2026-12-06)
- **Platform:** Web game on GitHub Pages, pass-and-play on one phone

Items marked **(default)** were not decided explicitly. They are the builder's best guess and can be changed.

## 1. Overview

Snack Picker is a two-player hidden-snack guessing game. Each player secretly hides their icon on one snack. Players then take turns picking snacks. Whoever picks the other player's secret snack loses the round. It's a game of memory, bluffing and nerve.

## 2. Goals

- A fun, quick game Arthur and Robert can play together on one phone.
- A static web page with no server.
- Plays well in a phone's web browser (Safari with its toolbars showing), and also full screen via Add to Home Screen.

**Non-goals (for now):** native iOS app, online play across two devices, accounts, leaderboards, saved history.

## 3. Players and setup

- Two players share one device and pass it back and forth.
- **Player 1 is pink, Player 2 is blue.**
- Each player types their **name**. Messages and the scoreboard use it ("That's Arthur's snack! You lose!").
- Each player chooses an **icon**: plain grey, in the style of the Apple Shortcuts app, from the open-source **Phosphor** icon set. No Apple products, Apple logos or any company logos (Phosphor's brand/logo icons are excluded). Both players may choose the same icon. **(default)**
- **Snack mode** is chosen once, at the start of a game, and used for all 3 rounds:
  - **Candy** (like a peanut-butter cup or chocolate bar)
  - **Crackers** (like goldfish crackers or cheese squares)
  - **Fruit** (like apples or strawberries)
  - **Cheese** (like cheddar, Swiss, brie, blue cheese, gouda, mozzarella or parmesan). No red-wax mini wheels; that look belongs to one brand.
  - **Nuts** (like pistachios, almonds, cashews, peanut brittle or trail mix)
  - **Cookies** (like chocolate chip, oatmeal raisin, macarons or gingerbread men). No embossed chocolate sandwich cookies; that pattern belongs to one brand.
  - **Breads** (like a baguette, croissant, bagel, naan or cinnamon roll)
  - **Charcuterie** (like pepperoni, salami, bacon, prosciutto, ham or beef jerky)
  - **Sampler:** every round's board takes snacks from all eight kinds, at least one of each (like the bonus board).
  - **Random:** the game picks one of the eight kinds for you and says which. **Play Again: same mode** picks again at random. **(default)**
  - More modes may come later.

## 4. The board

- **The board looks like a wooden cheese board**, with the 21 snacks laid out on it.
- **Portrait: 3 across × 7 down. Landscape: 7 across × 3 down.**
- **Turning the phone mid-round keeps the snacks where they physically are**, as if the board were sitting on a table and the phone turned around it. A snack in the top-left corner moves to the corner that's now in the same physical place, so players' memory of positions still works. **(default)**
- The board is sized to fit the visible screen in a phone browser, including when Safari's toolbars are showing, with no scrolling. Touch targets stay comfortably above 44pt.
- **Every snack on a board is different:** each mode has **30 different snacks**, and every round's board shows **21 of them picked at random**, in random positions. So the same mode looks different from round to round and game to game. That's 240 photos across the 8 modes. The full lineup is in `js/snacks.js`, and the art rules are in [ART-SPEC.md](ART-SPEC.md).
- The bonus board (and every Sampler board) picks 21 different snacks at random from all 240, with at least one from each of the 8 modes.
- Snack art is **photo-realistic** but **unbranded**: AI-generated on-device and cut out onto the board. A peanut-butter cup looks like the real thing, with no brand name, wrapper logo or trademark. See [ART-SPEC.md](ART-SPEC.md).

## 5. Gameplay

### 5.1 Hiding phase

1. A "look away" screen tells the other player to close their eyes. The hiding player taps **Ready**.
2. The hiding player taps a snack. Their icon falls onto it, then disappears, leaving the snack looking completely normal.
3. A "pass the phone" screen appears.
4. Repeat for Player 2.
5. **Both players may hide on the same snack.** Nothing happens when Player 2 hides there: the icon drops and disappears as usual, so neither player knows. That snack is then *both* players' secret, so whoever picks it first loses, even the player picking it as their own (5.2).

### 5.2 Picking phase

- **Player 1 always picks first.** Players alternate, tapping one snack per turn.
- A banner in the current player's colour shows whose turn it is.
- **Each player has their own pick list.** A snack the other player picked can still be picked; nothing one player picks blocks the other.
- **Safe snack:** a quick bounce confirms the tap, the snack gets a **halo** in the picker's colour, and the turn passes. A snack both players have picked gets a halo that's half pink (left) and half blue (right).
- **Your own secret snack:** an ordinary safe pick (halo, turn passes), unless the other player secretly hid there too, in which case it's their snack and you lose. This keeps copying risky: a snack in the other player's colour might be their own secret, picked as bait.
- **Snack you already picked yourself:** "You already selected this snack, try another snack." The same player picks again. No penalty.
- **The other player's secret snack:** the snack disappears, "That's Arthur's snack! You lose!" appears (using the other player's name), and the picker loses the round.

Players keep picking until someone uncovers the other player's snack. A round always ends: each player has only 20 safe snacks.

**Why your own snack is a safe pick:** with separate lists, if your own secret just said "already selected", any snack the other player picked safely would be proven safe for you. Player 2 could copy every Player 1 pick with no risk and win almost every round.

**Fairness note:** with random picking, Player 1, who always picks first, loses about 52% of rounds (11 in 21), so Player 2 has a small edge of about 52/48. Until v0.5, Player 2 could lose while hiding, which evened this out to about 50/50; that rule was dropped by choice.

## 6. Rounds and scoring

- A game is **3 rounds**, always all 3, with no time limit.
- After a round, the game moves to the next round automatically after a short pause.
- The score is shown throughout.
- After round 3, a winner screen with a celebration (section 7) and two green buttons:
  - **Play Again: same mode**
  - **Play Again: new mode**
- Play Again keeps both players' names and icons. **(default)**

## 7. Winning celebration

- Confetti and balloons, recreated in the browser in the spirit of Apple Messages screen effects (canvas-confetti plus a simple balloon animation).
- Shown for the **overall game winner** after round 3 and for the **bonus winner**. Individual rounds get a short winner banner. **(default)**
- No sound effects at all.

## 8. Bonus game

Unlocked when one player wins all 3 rounds (3–0).

- **Mixed board:** players don't choose a mode. The game randomly mixes candy, crackers, fruit, cheese, nuts and cookies on one board.
- **Two secret snacks each.** A player must hide on two different snacks.
  - Player 2 may hide on one or both of Player 1's snacks (same as 5.1.5); a shared snack loses for whoever picks it first. A player can't hide twice on the same snack.
  - Picking **either** of the other player's snacks loses. **(default)**
  - Picking one of your own snacks is a safe pick, as in the main game.
- **Chess clock:** each player has **1:30**. A player's clock runs only during their own picking turn and pauses during hiding and hand-offs. **Whoever runs out of time loses.**
- Player 1 picks first.
- The bonus result is for bragging rights and doesn't change the 3-round score. **(default)**
- Winning the bonus gets the same confetti and balloons; no trophy.

## 9. Technical approach

- Static HTML, CSS and JavaScript on GitHub Pages; no build step, server or login.
- **Phone browser first** (Arthur's iPhone 16e, Safari), portrait and landscape. Uses dynamic viewport units and safe-area insets so the layout fits whether or not the browser toolbars are showing.
- Add to Home Screen supported (web app manifest, icons, full-screen display).
- **Saves the game in progress** to the browser's local storage, so a reload or iOS closing the page doesn't lose a game. This isn't saved history: only the current game is kept, and it's replaced when a new game starts. **(default)**
- **Works offline** after the first visit (service worker). **(default)**
- No third-party requests at runtime: Phosphor icons and canvas-confetti are bundled with the game, not loaded from a CDN. No analytics or tracking.

## 10. Decisions log

| # | Question | Decision |
|---|----------|----------|
| 1 | Snack art | Photo-realistic, unbranded, AI-generated on-device (FLUX.1-schnell), cut out on a transparent background. Replaced the first version's SVG drawings. |
| 2 | Bonus timer | 1:30 per player, chess-clock style; running out loses |
| 3 | Both players hide on the same snack | Allowed; it's both players' secret, and whoever picks it first loses (2026-12-05; was: Player 2 loses the round) |
| 4 | Repeat picks | Each player has their own pick list. Repeating your own pick is free (message, pick again); picking a snack the other player picked is allowed (2026-12-02) |
| 5 | Who picks first | Always Player 1 |
| 6 | Snack mode | Chosen once per 3-round game; Play Again offers same or new mode. Modes: candy, crackers, fruit, cheese, nuts, cookies, breads, charcuterie, plus Sampler and Random (2026-12-06) |
| 7 | Grid | A wooden cheese board: 3 × 7 in portrait, 7 × 3 in landscape, sized for a phone browser |
| 8 | Bonus celebration | Same as any win; no trophy |
| 9 | Sound | None |
| 10 | Icons | Any grey Phosphor icon; no Apple products or company logos |
| 11 | Snack variety | Every snack on a board is different: 30 per mode, 21 picked at random for each board; 240 in total (2026-12-06) |
| 12 | Landscape | Supported: 7 × 3, and the board turns with the phone |
| 13 | Cheese mode | Added as a fourth mode |
| 14 | Picked snacks | Halo in the picker's colour; half pink, half blue when both picked it (2026-12-02) |
| 15 | Picking your own secret | An ordinary safe pick, so copying the other player isn't risk-free (2026-12-02) |
| 16 | More snacks | Added Nuts and Cookies (21 each), Sampler (all kinds on every board) and Random (one kind picked for you) (2026-12-05) |
| 17 | Bigger lineups | 30 snacks per mode with 21 drawn at random per board; added Breads and Charcuterie (2026-12-06) |

## 11. Open questions

All remaining items are marked **(default)** above. None of them block building.
