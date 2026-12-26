#!/bin/sh
# Builds the Tappio web app from the React Native app, so the website runs the same app as the phone.
#   web01labs.com/tappio/app/  the full app (and the page people see when they open a card link)
#   web01labs.com/tappio/c/    short card links, forwarded to the app
# Run from the repo root after changing the app.
set -e
cd mobile && rm -rf /tmp/tappio-web && CI=1 npx expo export -p web --output-dir /tmp/tappio-web && cd ..
rm -rf tappio/app && cp -r /tmp/tappio-web tappio/app
cp tappio/img/icon-192.png tappio/img/icon-512.png tappio/app/
cat > tappio/app/manifest.json <<'JSON'
{
  "name": "Tappio",
  "short_name": "Tappio",
  "description": "Your business card, alive. Share by QR code, scan event badges, take meeting notes.",
  "start_url": "/tappio/app/",
  "scope": "/tappio/",
  "display": "standalone",
  "background_color": "#ff5b1f",
  "theme_color": "#111111",
  "icons": [
    {"src": "icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable"},
    {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}
  ]
}
JSON
python3 - <<'PY'
import re
p='tappio/app/index.html'; s=open(p).read()
head='<title>Tappio</title><meta name="description" content="Your business card, alive. Free, no account, your data stays on your device."><meta name="theme-color" content="#111111"><link rel="manifest" href="/tappio/app/manifest.json"><link rel="icon" href="/tappio/app/icon-192.png"><link rel="apple-touch-icon" href="/tappio/app/icon-192.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Tappio">'
s=re.sub(r'<title>.*?</title>',head,s,count=1)
s=re.sub(r'<link rel="icon"[^>]*favicon[^>]*>','',s)
open(p,'w').write(s)
PY
rm -rf tappio/c && mkdir -p tappio/c
cat > tappio/c/index.html <<'HTML'
<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Tappio card</title><meta name="robots" content="noindex">
<script>location.replace('/tappio/app/' + location.hash);</script></head>
<body><p>Opening the card… <a href="/tappio/app/">Continue</a></p></body></html>
HTML
echo "Web app rebuilt in tappio/app"
