# Tappio → Google Wallet service

`worker.js` is a single-file Cloudflare Worker. It turns a Tappio card into a Google Wallet pass and
returns a "Save to Google Wallet" link. It stores nothing.

## One-time setup

1. **Google Wallet issuer**: https://pay.google.com/business/console → create the issuer account
   (business name: web01labs) → copy the **Issuer ID**.
2. **Google Cloud**: https://console.cloud.google.com → new project `tappio-wallet` →
   enable **Google Wallet API** → IAM & Admin → Service accounts → create `tappio-wallet` →
   Keys → Add key → JSON. Keep the file private.
3. **Give the service account access**: Wallet console → Users → invite the service account email as **Developer**.
4. **Cloudflare**: https://dash.cloudflare.com → Workers & Pages → Create → Worker → name `tappio-wallet` →
   Edit code → paste `worker.js` → Deploy. Then Settings → Variables and secrets:
   - `ISSUER_ID` (Text): the Issuer ID
   - `SA_EMAIL` (Text): `client_email` from the JSON file
   - `SA_KEY` (Secret): `private_key` from the JSON file (the whole value, including BEGIN/END lines)
5. Open `https://tappio-wallet.<your-subdomain>.workers.dev/` – it should say `{"ok":true,...}`.
6. Put that address in `tappio/wallet.json` as `endpoint`. The app shows **Add to Google Wallet** from then on.
7. Wallet console → **Request publishing access**. Until Google approves, only test accounts added in the console can save passes.

Test locally: `node /tmp/wtest.mjs` style tests sign with a throwaway key and a fake Google API.

## Live setup (Dec 2026)

- Worker: https://tappio-wallet.ameykulkarni10.workers.dev (Cloudflare account ameykulkarni10@gmail.com)
- Issuer: web01labs, Issuer ID 3388000000023278357
- Google Cloud project: tappio-wallet; service account tappio-wallet@tappio-wallet.iam.gserviceaccount.com (Wallet console: Developer)
- Status: demo mode (passes say TEST ONLY) until publishing access is approved
