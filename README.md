# ♠ Poker Night Ledger

A dealer's scoreboard for poker nights. Pick a date and time slot (Morning / Afternoon / Evening / Night), seat the players, enter each player's net result after every game, then hit **Settle up** for the final count and who pays whom.

## Deploy on GitHub Pages
1. Create a new repo and push these files to the `main` branch.
2. Go to **Settings → Pages**, set Source to **Deploy from a branch**, choose `main` and `/ (root)`, then Save.
3. Your site goes live at `https://<username>.github.io/<repo>/`.

## How it works
- Entries are saved in the browser's `localStorage`, so they stay on the dealer's device. Use **Export backup** and **Import backup** to move a night to another device.
- Enter positive numbers for chips won and negative for chips lost (the ± button flips the sign).
- **Settle up** ranks the players, checks that wins and losses balance, and suggests the fewest payments to square everyone.

## Customise
Replace `assets/bg.jpg` to change the background. Colours are CSS variables at the top of `style.css`.
