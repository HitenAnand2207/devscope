# Host DevScope for free

Everything below uses free plans. You need a GitHub account; the other accounts can be created by signing in with it.

| Part | Service | Free allowance | Needed? |
|---|---|---|---|
| Website | [Vercel Hobby](https://vercel.com/docs/plans/hobby) | 1 million function calls and 100 GB transfer a month | Yes |
| GitHub data | GitHub token | 5,000 requests an hour | Strongly recommended |
| Sign-in | GitHub OAuth app | No charge | Optional |
| AI summaries | [Groq](https://console.groq.com) | Rate-limited free tier | Optional |
| Snapshot links | [Upstash Redis](https://upstash.com/pricing/redis) | 500,000 commands a month, 250 MB | Optional |

Limits were checked in December 2026.

**Vercel Hobby is for personal, non-commercial projects only.** If DevScope ever earns money, it needs a paid plan or another host. When a Hobby limit runs out, the feature pauses rather than billing you. You will never be charged as long as you stay on Hobby and don't start a Pro trial.

## 1. Create a GitHub token

1. Open <https://github.com/settings/tokens> and choose **Generate new token (classic)**.
2. Name it `devscope`, pick an expiry, and **leave every scope unticked**. It then reads public data only.
3. Copy it. Put it in `.env.local` as `GITHUB_TOKEN=...` for local use, and keep it for step 4.

When it expires, the site keeps working with a lower limit and without contribution history until you replace it.

## 2. Check it locally

```powershell
npm install
```
```powershell
npm run ci
```
```powershell
npm run dev
```

`npm run ci` runs the same lint, tests and build as GitHub Actions.

## 3. Push to GitHub

Commit your changes and push to `main`. `.env.local` and `data/` are ignored by Git, so your keys stay on your computer.

## 4. Deploy on Vercel

1. Go to <https://vercel.com/new>, sign in with GitHub and choose the **Hobby** plan.
2. Import the `devscope` repository. Vercel recognises Next.js, so leave the build settings alone.
3. Under **Environment Variables**, add `GITHUB_TOKEN` and, if you have one, `GROQ_API_KEY`.
4. Choose **Deploy**. You get a free `https://<name>.vercel.app` address with HTTPS.

From now on every push to `main` redeploys the site.

## 5. Turn on sign-in (optional)

1. Open <https://github.com/settings/developers>, then **OAuth Apps**, **New OAuth App**.
2. Homepage URL: `https://<name>.vercel.app`
3. Authorization callback URL: `https://<name>.vercel.app/api/auth/callback`
4. Register it, then choose **Generate a new client secret**.
5. Make a session secret:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
6. In Vercel, open **Settings, Environment Variables** and add these for **Production**:
   `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `SESSION_SECRET`.
7. Redeploy: **Deployments**, the menu on the latest one, **Redeploy**. New variables only apply to new deployments.

To try sign-in locally, register a second OAuth app with the callback `http://localhost:3000/api/auth/callback`, and put its values in `.env.local`. Use a different `SESSION_SECRET` from production.

## 6. Turn on snapshot links (optional)

Vercel has no permanent disk, so snapshots need a small database. Without one the menu item is hidden and everything else works.

1. Create a free Redis database at <https://console.upstash.com>.
2. Copy the REST URL and token into Vercel as `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
3. Redeploy.

Snapshots expire after 180 days, which keeps the database inside the free allowance.

## If something goes wrong

| What you see | Fix |
|---|---|
| "Showing the day each repository was last pushed" | `GITHUB_TOKEN` is missing or expired |
| "GitHub's hourly limit is used up" | Add `GITHUB_TOKEN`, or sign in |
| No Sign in button on the live site | One of the three sign-in variables is missing, or `SESSION_SECRET` is under 32 characters |
| GitHub says the redirect URI does not match | The callback URL must match the site address exactly |
| Summaries never say "Written by AI" | Check the key, and that `GROQ_MODEL` is still offered at <https://console.groq.com/docs/models> |
| A change to a variable did nothing | Redeploy |

Never paste keys into code, issues or chat. If one leaks, revoke it where you created it and make a new one.
