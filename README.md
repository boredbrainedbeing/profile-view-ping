# profile-view-ping
![](https://profile-view-ping.anu723jain.workers.dev/pixel.svg?label=REPO-profile-view-ping&tz=Asia/Kolkata)
Self-hosted `1x1` invisible SVG tracking pixel for GitHub profile READMEs. Runs on the free tier of Cloudflare Workers + D1 SQLite, logs anonymous timestamps for CSV export, and optionally sends instant Discord webhook alerts.

## What it records (and what it doesn't)

GitHub fetches README images through its `github-camo` proxy instead of the visitor's browser, so visitor IPs, locations, referrers, and GitHub usernames are never exposed. Each hit records:

- `label` — tag from `?label=` so one Worker can track multiple READMEs
- `event` — `your profile was viewed`
- `date` & `time` — formatted in the IANA timezone passed via `?tz=` (defaults to `UTC`)
- `day_of_week` — `Mon`–`Sun` in that timezone
- `tz` — active timezone used to format the hit
- `iso_utc` — exact UTC ISO timestamp
- `source` — `camo` for GitHub proxy requests, `direct` for direct hits
- `user_agent` — request user-agent (truncated to 200 characters)

## Setup (Cloudflare Dashboard)

1. **Create the Worker:** Go to **Workers & Pages → Create**, create a Worker named `profile-view-ping`, and deploy the starter template.
2. **Create the D1 database:** Go to **Storage & Databases → D1 SQL Database → Create**, name it `profile-views`, open its **Console** tab, and run the SQL in [`schema.sql`](./schema.sql).
3. **Bind D1 to the Worker:** Open `profile-view-ping` → **Settings → Bindings → Add → D1 database**, set **Variable name** to `DB`, and pick `profile-views`.
4. **Add Secrets:** Under **Settings → Variables and Secrets**, add:
   - `EXPORT_TOKEN` (**Secret**): a random password (letters and numbers only, no `&`, `?`, `#`, or spaces) to protect CSV downloads.
   - `DISCORD_WEBHOOK_URL` (**Secret**, optional): a private Discord channel webhook URL for live pings.
5. **Deploy the code:** Open **Edit code**, paste [`src/index.js`](./src/index.js), and click **Deploy**.

## Optional: Discord Webhook Alerts

1. In Discord, click **`+`** (**Add a Server**) → **Create My Own** → **For me and my friends**, and name it (for example, `Alerts`).
2. Hover over `#general`, click the **gear icon** (**Edit Channel**), and open **Integrations → Webhooks → New Webhook**.
3. Expand the new webhook, optionally rename it (for example, `GitHub Views`), and click **Copy Webhook URL**.
4. In Cloudflare, open `profile-view-ping` → **Settings → Variables and Secrets → Add variable**, set **Key** to `DISCORD_WEBHOOK_URL`, check **Secret**, paste the webhook URL into **Value**, and deploy.

## Usage

Add the pixel to your profile `README.md` (replace `<your-subdomain>` and adjust `tz` to any valid IANA timezone, such as `Asia/Kolkata`):

```markdown
![](https://profile-view-ping.<your-subdomain>.workers.dev/pixel.svg?label=main&tz=Asia/Kolkata)
```

Download your CSV anytime (omit `&label=main` to include every label):

```text
https://profile-view-ping.<your-subdomain>.workers.dev/export.csv?token=YOUR_EXPORT_TOKEN&label=main
```

## Notes

- Your own profile loads, README edits, link previewers, and bots also trigger image fetches.
- Never commit your `EXPORT_TOKEN`, `DISCORD_WEBHOOK_URL`, Cloudflare account ID, or real D1 `database_id`.

## License

MIT
