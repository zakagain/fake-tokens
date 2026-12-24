# Token activity

A small, dark dashboard for your token usage. It has four looks: a pitch-black profile with a contribution heatmap, a balance card in the style of OpenAI / Codex, a charcoal usage card in the style of Anthropic / Claude, and a terminal-style insights card with a cyan activity matrix. You switch between them with one click.

Everything is plain HTML, CSS and JavaScript. No packages, no build step, no network calls.

![Screenshot of the dashboard](img/screenshot.png)

**Live demo:** [www.zakariyakhalid.com/tokens](https://zakariyakhalid.com/tokens)

## What you can do

- Switch between **Codex**, **Codex usage**, **Claude model usage** and **Claude token usage** from the top bar or the settings drawer. Your choice is remembered.
- Switch between dark and light mode with the ☀ / ☾ pill next to the style switcher or inside the settings drawer. Your choice is remembered, and links can set it with `?theme=light` or `?theme=dark`. Each style has its own light palette: cool alabaster, warm parchment and warm stone.
- Change the name, handle and initials. The avatar color comes from a hash of the name and initials, so it changes by itself as you type.
- Upload a photo for the avatar, then zoom and nudge it until the crop looks right.
- See your tokens by day, by week, or as a running total. Hover any day, bar or point for the exact number.
- Fill in the Codex usage card: remaining percentages for the 5-hour, weekly and code review limits and the credits count, and show or hide the Code review and Credits cards. Card text stays fixed. Bar colors follow the remaining percentage in a smooth ramp with steady brightness: coral red when low, orange and gold near the middle, then green when full.
- Fill in the Claude model usage card: rate limits, reset times, session cost, line changes, token breakdown and the percentages in the limits section.
- Fill in the Claude token usage card: sessions, messages, total tokens, active days, peak hour, favorite model and matrix density. The card also has Overview and Models tabs, plus model and time filters.
- Download a clean PNG of whichever style you are looking at. The gear and buttons stay out of the picture. The export uses a fixed landscape canvas, so a phone and a desktop get the same image.

## The four styles

**Codex** is the minimal profile. A round avatar with your name and handle, four stats in a pill, and a year of activity as a grid of small blue squares. The darkest blue square is your peak day, marked with a soft ring. Above the grid you can switch between daily, weekly and cumulative views.

**Codex usage** is a balance card in the style of OpenAI / Codex. A "Balance" heading sits above four tiles in a 2 × 2 grid: 5 hour usage limit, Weekly usage limit, Code review and Credits remaining. The three limit tiles show the remaining percentage, a bar that fills to that percentage and, for the two rate limits, a reset line. The Credits tile shows the credits count, a plus badge and a help line. The card text (titles, reset lines and help text) is fixed. The remaining percentages and credits count are editable in the settings drawer, along with showing or hiding the Code review and Credits tiles.

**Claude model usage** is a wide charcoal usage card. The top row holds the two rate limits, each with a reset time and a filled progress bar. Below that, "This session" shows cost, timing and line changes, while "Breakdown" lists input, output and cache tokens. The last section explains what is using your limits, with a time-range and model dropdown that both change the percentage.

**Claude token usage** is a terminal-style insights card. The top bar has Overview and Models tabs on the left and filter pills for model and timeframe on the right. Overview shows six stat cards (Sessions, Messages, Total tokens, Active days, Peak hour, Favorite model) above a 24 × 7 activity matrix in shades of cyan and blue. Hover any square to see the day, hour and token volume. Models shows a per-model breakdown for Claude Sonnet 4, Claude Opus 4 and Claude Haiku 4. At the bottom of the card, a line compares your total tokens with *War and Peace* and recalculates when you edit the total.

## Opening the settings

Click the gear in the top-right corner. The drawer has four parts:

- **Codex** — name, handle, initials, avatar color, avatar image, token totals, streaks and heatmap density.
- **Codex usage** — show or hide the Code review and Credits cards, the remaining percentages and the credits count.
- **Claude model usage** — the model label, both limits and reset texts, session numbers, the four token rows, and the context shares for 24h, 7d and 30d.
- **Claude token usage** — sessions, messages, total tokens, active days, peak hour, favorite model and matrix density.

The **Download PNG** button sits in the drawer too. Reset brings everything back to the starting values.

If you change the token totals in Codex, the Claude model usage card's 30-day volume line and the cumulative chart follow along. If you change Total tokens in Claude token usage, the stat card, the model breakdown, the matrix tooltips and the *War and Peace* comparison follow along.

## Settings in the link

The profile details, the style and the Claude token usage stats are written into the address, so you can bookmark or send a link to a specific setup:

```
?style=claude-tokens&name=Ada%20Lovelace&handle=@ada&peak=3.1B&lifetime=512B&tTotal=42.8M
```

| Parameter | What it sets | Default |
| --- | --- | --- |
| `style` | `codex`, `codex-usage`, `claude-model` or `claude-tokens` | `codex` |
| `theme` | `dark` or `light` | `dark` |
| `name`, `handle`, `initials` | Profile text | `Your Name`, `@yourhandle`, `YN` |
| `color` | Avatar color override, e.g. `%233B6E8C` | automatic |
| `peak`, `lifetime` | Token totals, short form or digits | `2.4B`, `248.6B` |
| `longest`, `current` | Streak lengths in days | `142`, `48` |
| `density` | Share of active days, 50–100 | `92` |
| `view` | `daily`, `weekly` or `cumulative` | `daily` |
| `tSessions`, `tMessages` | Claude token usage counts | `148`, `3420` |
| `tTotal` | Claude token usage total tokens, short form or digits | `42.8M` |
| `tActiveDays` | Active days | `24` |
| `tPeakHour` | Peak hour label | `2 PM` |
| `tFavorite` | Favorite model label | `Claude Sonnet 4` |
| `tDensity` | Matrix density, 20–100 | `65` |
| `tTab` | `overview` or `models` | `overview` |
| `tModelFilter` | `All`, `Sonnet` or `Opus` | `All` |
| `tTimeframe` | `7d`, `30d` or `all` | `30d` |

Old links that use `style=openai` or `style=claude` still open Codex or Claude model usage.

Your avatar image and every Codex usage and Claude model usage field are kept in this browser only. That keeps links short and avoids sending a photo inside a URL.

## A note on the data

The token history is generated on the page from a fixed seed, so the demo always looks the same. Change `YEAR` in `app.js` to move the calendar. The Claude token usage matrix uses its own fixed seed and a smooth hour-of-day pattern, so it also looks the same on every load.

## License

MIT — see [LICENSE](LICENSE).
