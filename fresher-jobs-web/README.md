# Fresher Jobs India - web app (Next.js + Vercel)

A website where you press a button and it scrapes fresher jobs and internships in India
(LinkedIn, Naukri, Indeed, Glassdoor, Wellfound) through Apify, filters out senior and
non-India jobs, ranks the rest by your skills, and shows a searchable table with CSV download.

## How it works

Vercel functions time out after seconds, but scrapers take minutes. So the app never waits:

1. **/api/start**   - starts the Apify scrapers and returns right away
2. **/api/status**  - the page asks every 5 seconds "finished yet?"
3. **/api/results** - when done, downloads the jobs, cleans and ranks them

Your Apify token only lives on the server (Vercel environment variables) - never in the browser.

## Step 1 - Test on your computer first

```bash
npm install
cp .env.example .env.local      # then edit .env.local: add APIFY_TOKEN and APP_PASSWORD
npm run dev                     # open http://localhost:3000
```

Leave **Test mode** ticked for the first run (1 keyword, 10 jobs per site, a few cents).
Enter your `APP_PASSWORD` on the page and press **Run test search**.

No token yet? See the filtering logic with fake data: `npx tsx scripts/demo-test.ts`

## Step 2 - Deploy to Vercel (free Hobby plan is enough)

1. Create a GitHub repo and push this folder (`.env.local` is git-ignored, so your token is not uploaded):
   ```bash
   git init && git add . && git commit -m "fresher jobs web"
   git branch -M main
   git remote add origin https://github.com/<you>/fresher-jobs-web.git
   git push -u origin main
   ```
2. Go to https://vercel.com/new, **Import** the repo. Framework is auto-detected as Next.js - leave the defaults.
3. Before clicking Deploy, open **Environment Variables** and add:
   - `APIFY_TOKEN` = your Apify token
   - `APP_PASSWORD` = a long password you choose
4. Click **Deploy**. Your app is live at `https://<project>.vercel.app`.

(Alternative with the CLI: `npx vercel`, then `npx vercel env add APIFY_TOKEN` and `APP_PASSWORD`, then `npx vercel --prod`.)

Changed an environment variable later? Redeploy for it to take effect.

## Things to know

- **Keep the tab open** while a search runs. Closing it stops the waiting, but the scrapers keep running (and costing) on Apify.
- **Cost** is the same as the Python version: a test run is a few cents, a full run roughly $1-3, mostly Indeed/Glassdoor. Apify's free monthly credit covers a few runs. Vercel Hobby is free.
- **Password**: without `APP_PASSWORD`, strangers could spend your Apify credits, so every API route refuses to work unless it is set and correct. There is also a cap of 20 scraper runs per click.
- **Edit searches**: defaults are in `lib/config.ts` (keywords, skills, cities, experience limit). Actor inputs are in `lib/actors.ts`.
- **Empty columns?** Each scraper names fields differently. Add the real field name to `normalize()` in `lib/process.ts`.
- **0 results from Wellfound?** In `lib/actors.ts` change `experience: "junior"` to `"any"`.
- Job sites restrict automated scraping. Use this for your own job search and apply manually.

## Verified vs not verified

Verified while building: TypeScript type-check and production build pass, the password check and input validation work on a running server, and the filtering logic matches the Python version on demo data.
Not verified: real Apify runs (no token was available here) and the actual Vercel deployment. Do the Step 1 test run before deploying.
