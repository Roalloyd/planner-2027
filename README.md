# 2027 — Your Year, Your Story

A personal planner that installs on iPhone and iPad like an app and syncs through your Google (Gmail) account.

- **Hosting:** Vercel, deployed from this GitHub repo
- **Sign-in and sync:** Supabase (Google sign-in, or a 6-digit code sent to your email)
- **Works offline:** changes are saved on the device first and sync when you're back online

```
.
├── public/                 ← what gets served
│   ├── index.html
│   ├── app.js              ← built from src/app.jsx (Vercel rebuilds it on every deploy)
│   ├── config.js           ← your Supabase URL + key go here
│   ├── sw.js               ← offline support
│   ├── manifest.webmanifest
│   ├── vendor/ical.min.js  ← reads calendar files
│   └── icons/
├── src/app.jsx             ← the app's source; edit this one
├── supabase/schema.sql     ← run once in Supabase
├── supabase/functions/ics-proxy/index.ts ← calendar link reader (step 8)
├── package.json
└── vercel.json
```

---

## 1. Create the Supabase project (about 5 minutes)

1. Go to [supabase.com](https://supabase.com), sign in, and click **New project**. Pick the Singapore region (closest to the Philippines) and set a database password.
2. When it's ready, open **SQL Editor → New query**, paste everything from `supabase/schema.sql`, and click **Run**. You should see "Success. No rows returned."
3. Open **Project Settings → API** (in newer dashboards: **Project Settings → API Keys**) and copy:
   - the **Project URL**, which looks like `https://abcdxyz.supabase.co`
   - the **anon / public** key, also called the **publishable** key
4. Paste both into `public/config.js`:

   ```js
   window.APP_CONFIG = {
     SUPABASE_URL: 'https://abcdxyz.supabase.co',
     SUPABASE_ANON_KEY: 'eyJhbGciOi...'
   };
   ```

   This key is meant to be public. The security rules in `schema.sql` make sure each account can only read its own data. **Never** put the `service_role` / secret key in this file.

## 2. Put it on GitHub

1. On GitHub, click **New repository**, name it `planner-2027`, and leave it empty: no README, no .gitignore.
2. Click **uploading an existing file**, then drag in the **contents** of this folder (`public`, `src`, `supabase`, `package.json`, `vercel.json`, `README.md`, `.gitignore`). Keep the folder structure as it is.
3. Click **Commit changes**.

> If the `.gitignore` file doesn't show up in Finder or Explorer, that's fine. It's optional.

## 3. Deploy on Vercel

1. Go to [vercel.com](https://vercel.com), sign in with GitHub, and click **Add New → Project**.
2. Import `planner-2027`. Leave **Framework Preset** on **Other**. The build settings come from `vercel.json`.
3. Click **Deploy**. When it finishes you get a link like `https://planner-2027.vercel.app`. **Copy it**; you need it for the next two steps.

## 4. Tell Supabase your site address

In Supabase, go to **Authentication → URL Configuration**:

- **Site URL:** `https://planner-2027.vercel.app` (your Vercel link)
- **Redirect URLs:** add `https://planner-2027.vercel.app/**`, and `http://localhost:3000/**` if you want to test on your computer

Click **Save**.

## 5. Turn on "Continue with Google"

**In Google Cloud:**

1. Go to [console.cloud.google.com](https://console.cloud.google.com) and create a project, for example "2027 Planner".
2. Go to **APIs & Services → OAuth consent screen** (newer consoles call it **Google Auth Platform → Branding / Audience**). Choose **External**, fill in the app name and your email, and save.
3. Under **Audience**, either click **Publish app**, or add every Gmail you'll use under **Test users**. Test mode only lets listed users sign in.
4. Go to **APIs & Services → Credentials → Create credentials → OAuth client ID** and set:
   - **Application type:** Web application
   - **Authorized JavaScript origins:** `https://planner-2027.vercel.app`
   - **Authorized redirect URIs:** `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`. Supabase shows this exact URL on the Google provider page.
5. Click **Create**, then copy the **Client ID** and **Client secret**.

**Back in Supabase:**

6. Go to **Authentication → Sign In / Providers → Google**, turn it on, paste the Client ID and Client secret, and click **Save**.

## 6. Turn on the email code (recommended for iPhone)

Inside a home-screen app, iOS sometimes opens Google sign-in in a separate browser sheet. The 6-digit email code avoids that.

1. In Supabase, go to **Authentication → Emails → Templates → Magic Link**.
2. Make sure the email body includes the code, for example:

   ```html
   <h2>Your 2027 sign-in code</h2>
   <p>Enter this code in the app: <strong>{{ .Token }}</strong></p>
   ```

3. Click **Save**.

Supabase's built-in email sender is rate-limited to a few emails an hour, which is plenty for personal use.

## 7. Install it on iPhone and iPad

1. Open your Vercel link in **Safari**.
2. Tap **Share → Add to Home Screen → Add**.
3. Open **2027** from the home screen, go to **Settings → Sign in to sync**, and use the same Gmail on every device.

Sign in **from the home-screen app**, not from Safari. iOS keeps their storage separate.

## Moving your data from the Claude version

1. In the Claude artifact, go to **Settings → Export backup**. This saves a `.json` file.
2. In the new app, sign in, then go to **Settings → Restore backup** and pick that file.

It uploads to your account and appears on your other devices.

## 8. Connected calendars: show Google and iPhone events (optional)

This shows your Google Calendar and iCloud events inside the planner, read-only, next to your tasks.

**A. Deploy the function (one time, about 3 minutes)**

1. In Supabase, go to **Edge Functions → Deploy a new function → Via Editor**.
2. Name it exactly `ics-proxy`.
3. Delete the sample code, paste everything from `supabase/functions/ics-proxy/index.ts`, and click **Deploy function**.
4. Leave **Verify JWT** on. Only people signed in to your planner can use the function.

**B. Get your calendar links**

- **Google Calendar** (on a computer): Settings → click the calendar on the left → **Integrate calendar** → copy **Secret address in iCal format**. Repeat for each calendar you want, for example Work and Personal.
- **iPhone / iCloud:** Calendar app → **Calendars** → ⓘ next to a calendar → turn on **Public Calendar** → **Share Link…** → Copy.
  - Anyone who has this link can view the calendar, so don't post it anywhere.
  - If the calendars on your iPhone are really Google calendars, use the Google link instead.

**C. Connect them in the app**

1. Go to **Settings → Connected calendars**.
2. Paste a link, give it a name and a color, and tap **Connect**.
3. Its events appear in the **Calendar** tab and on **Today's plan**. Tap the chips above the calendar to show or hide each one.

The links are saved to your account, so connecting them once covers your iPhone and iPad.

**Good to know**

- Events are view-only. Edit or delete them in Google or iOS Calendar.
- The planner refreshes them when you open it and every 15 minutes while it's open. Tap **Refresh** in Settings to update right away.
- Google's private feed can take a while to pick up brand-new events, sometimes a few hours. iCloud updates faster.
- If a calendar shows "The ics-proxy function isn't deployed yet", repeat step A and check that the name is exactly `ics-proxy`.
- If you remove a link from Google ("Reset" secret address) or turn off Public Calendar on iPhone, the planner can no longer read it. Paste the new link.

---

## Making changes later

- Edit `src/app.jsx` and commit. Vercel rebuilds `public/app.js` automatically.
- To get updates onto phones faster, change `VERSION` at the top of `public/sw.js` (for example `v2`) in the same commit.
- To test on your computer, run `npm install` once, then `npm run dev`, and open http://localhost:3000.

## How sync works

Every section of the app (tasks, habits, goals, and so on) is saved on the device first, then uploaded about half a second after you stop typing.

- **Newest edit wins.** If an older edit arrives late from a phone that was offline, the database keeps the newer one.
- **Live updates.** When the app is open on two devices, changes appear on the other one within a second or two.
- **Catch-up.** Coming back to the app, or coming back online, pulls the latest.
- **Separate accounts.** If a different Google account signs in on the same device, that device starts fresh, so two accounts never mix.

## Troubleshooting

| What you see | Fix |
|---|---|
| Settings says "Sync isn't set up yet" | `public/config.js` still has the placeholder values. Paste your Supabase URL and key, then commit. |
| Google says `redirect_uri_mismatch` | The redirect URI in Google Cloud must be exactly `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`. |
| Google says "Access blocked: app not verified" or "not a test user" | Add your Gmail as a Test user, or publish the consent screen. |
| After Google sign-in you land on a Supabase or localhost page | Set the **Site URL** and **Redirect URLs** in step 4 to your Vercel link. |
| Signed in on iPhone, but it isn't signed in when opened from the home screen | Sign in from inside the home-screen app. Use the email code if Google keeps bouncing to Safari. |
| Phone still shows the old version after a deploy | Bump `VERSION` in `sw.js`, then close the app fully and reopen it. |
