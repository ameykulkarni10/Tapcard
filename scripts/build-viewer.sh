#!/bin/sh
# Rebuilds the card viewer (web01labs.com/tappio/c/) from the React Native app, so people who scan
# a card see the same animated designs as the app. Run from the repo root after changing card designs.
set -e
cd mobile && rm -rf /tmp/tappio-viewer && CI=1 npx expo export -p web --output-dir /tmp/tappio-viewer && cd ..
rm -rf tappio/c && cp -r /tmp/tappio-viewer tappio/c
python3 - <<'PY'
import re
p='tappio/c/index.html'; s=open(p).read()
s=re.sub(r'<title>.*?</title>','<title>Tappio card</title><meta name="description" content="Save this contact in one tap."><meta name="theme-color" content="#111111"><link rel="icon" href="/tappio/img/icon-192.png"><meta name="robots" content="noindex">',s,count=1)
open(p,'w').write(s)
PY
echo "Viewer rebuilt in tappio/c"
