# TapCard

A digital visiting card web app. Nobody downloads anything: the QR code and the NFC card both open the person's card in a phone browser.

## How it works
- **My card:** fill in your details. The QR code holds your card link (your details are packed into the link itself, so there's no server or database).
- **Share:** people scan your QR code with the phone camera, or tap your NFC card, and see your card. Then they tap **Save to phone contacts**.
- **Scan:** scan other people's TapCards with the live camera (or a photo), add where you met and a note.
- **Contacts:** search, save to phone, or export all as one .vcf file.
- **Optional install:** "Add to Home Screen" makes it work like an app, offline too.

## Put it online (free, about 2 minutes)
The camera, NFC and offline mode need HTTPS, so host the folder:

1. **Netlify Drop:** open app.netlify.com/drop and drag this whole folder in. You get a link like `https://your-name.netlify.app`.
2. Or **GitHub Pages:** push the folder to a repo, then go to Settings > Pages > Deploy from branch.

## NFC cards
- Buy blank **NTAG215/216** NFC cards or stickers.
- **Android (Chrome):** My card > Write to NFC card, then hold the card to the phone.
- **iPhone:** copy your link (Share my link), then write it as a URL with a free app like NFC Tools. You only do this once.
- After that, any iPhone or Android that taps the card opens your TapCard with no app needed.

Note: if you change your details, re-write the NFC card (the link changes).

## Files
`index.html` (the app), `qrcode.js` + `jsQR.js` (QR libraries, bundled), `sw.js` (offline), `manifest.json` + icons (home-screen install).
