# DevScope

[![CI](https://github.com/HitenAnand2207/devscope/actions/workflows/ci.yml/badge.svg)](https://github.com/HitenAnand2207/devscope/actions/workflows/ci.yml)

See a year of someone's GitHub work at a glance: when they contribute, what they build with, and which projects people use.

## What it does

- **Year dial**: every day of the last year, one spoke per week
- **Activity score** with its working shown
- **Languages, months and repositories**, with search, filters, side-by-side comparison and CSV export
- **Profile comparison** at `/compare/<a>/<b>`
- **Sharing**: links with preview images, dated snapshots, Markdown, HTML, JSON and a README badge
- **Optional sign-in with GitHub**, using no extra permissions
- **Optional AI summary** through Groq, with a plain-text fallback

## Run it

Needs Node.js 22.12 or later.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Every setting in `.env.local` is optional, but without a `GITHUB_TOKEN` there is no contribution history. [HOSTING.md](HOSTING.md) explains each one and how to put the site online for free.

`npm run ci` runs lint, tests and a production build.

## How the score works

| Part | Points | Full marks at |
|---|---|---|
| Consistency | 40 | Active every week of the year |
| Recent work | 30 | 5 repositories pushed in 90 days |
| Reach | 20 | About 10,000 stars, on a logarithmic scale |
| Profile | 10 | All six profile fields filled in |

It is a rough guide from public data and says nothing about code quality.

## How it is built

Next.js (App Router), React and Tailwind CSS. Charts are plain SVG and HTML.

| Path | Purpose |
|---|---|
| `app/u/[username]`, `app/compare`, `app/s/[id]` | Report, comparison and snapshot pages |
| `app/components` | Interface |
| `app/utils/github.js`, `analysis.js` | GitHub requests, calculations, caching |
| `app/utils/session.js`, `auth.js`, `app/api/auth` | Encrypted-cookie sign-in |
| `app/utils/snapshots.js` | Snapshot storage |

`/api/suggest?q=octo` returns the search suggestions. Private GitHub profiles get a notice instead of a report: the API only reports zeros for them, so `isPrivateProfile` confirms it from the public profile page.

The same data is available as JSON from `/api/analyze?username=octocat`.
