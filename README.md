# Token activity

A small, dark dashboard for your token usage. It has two looks: a pitch-black profile with a contribution heatmap, and a charcoal usage card in the style of Anthropic / Claude. You switch between them with one click.

Everything is plain HTML, CSS and JavaScript. No packages, no build step, no network calls.

![Screenshot of the dashboard](docs/screenshot.png)

*Screenshot placeholder — add your own capture as `docs/screenshot.png`.*

**Live demo:** `https://your-user.github.io/your-repo` — *placeholder, replace with your link*

## What you can do

- Switch between **OpenAI / Codex** and **Anthropic / Claude** from the top bar or the settings drawer. Your choice is remembered.
- Change the name, handle and initials. The avatar color comes from a hash of the name and initials, so it changes by itself as you type.
- Upload a photo for the avatar, then zoom and nudge it until the crop looks right.
- See your tokens by day, by week, or as a running total. Hover any day, bar or point for the exact number.
- Fill in the Claude-style card: rate limits, reset times, session cost, line changes, token breakdown and the percentages in the limits section.
- Download a clean PNG of whichever style you are looking at. The gear and buttons stay out of the picture.

## The two styles

**OpenAI / Codex** is the minimal profile. A round avatar, your name and handle, four stats in a pill, and a year of activity as a grid of small blue squares. The darkest blue square is your peak day, marked with a soft ring. Above the grid you can switch between daily, weekly and cumulative views.

**Anthropic / Claude** is a wide usage card. The top row holds the two rate limits, each with a reset time and a filled progress bar. Below that, "This session" shows cost, timing and line changes, while "Breakdown" lists input, output and cache tokens. The last section explains what is using your limits, with a time-range and model dropdown that both change the percentage.

## Opening the settings

Click the gear in the top-right corner. The drawer has two parts:

- **Profile & OpenAI Stats** — name, handle, initials, avatar color, avatar image, token totals, streaks and heatmap density.
- **Claude Session & Limits** — the model label, both limits and reset texts, session numbers, the four token rows, and the context shares for 24h, 7d and 30d.

The **Download PNG** button sits in the drawer too. Reset brings everything back to the starting values.

If you change the token totals, the Claude card's 30-day volume line and the cumulative chart follow along.

## Settings in the link

The profile details and the style are written into the address, so you can bookmark or send a link to a specific setup:

```
?style=claude&name=Ada%20Lovelace&handle=@ada&peak=3.1B&lifetime=512B
```

| Parameter | What it sets | Default |
| --- | --- | --- |
| `style` | `openai` or `claude` | `openai` |
| `name`, `handle`, `initials` | Profile text | `Your Name`, `@yourhandle`, `YN` |
| `color` | Avatar color override, e.g. `%233B6E8C` | automatic |
| `peak`, `lifetime` | Token totals, short form or digits | `2.4B`, `248.6B` |
| `longest`, `current` | Streak lengths in days | `142`, `48` |
| `density` | Share of active days, 50–100 | `92` |
| `view` | `daily`, `weekly` or `cumulative` | `daily` |

Your avatar image and every Claude field are kept in this browser only. That keeps links short and avoids sending a photo inside a URL.

## Files

```
index.html    markup for both styles and the drawer
styles.css    theme, layouts, charts, tooltips
app.js        data, charts, avatar hash, saved state, PNG export
LICENSE       MIT
README.md     this file
```

## A note on the data

The token history is generated on the page from a fixed seed, so the demo always looks the same. Change `YEAR` in `app.js` to move the calendar.

## License

MIT — see [LICENSE](LICENSE).
