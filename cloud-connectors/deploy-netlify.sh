#!/bin/bash
echo "Deploying to Netlify..."
command -v netlify &>/dev/null || npm install -g netlify-cli
cd "$(dirname "$0")/../dashboard"
npm run build
netlify deploy --prod --auth "$NETLIFY_AUTH_TOKEN" --site "$NETLIFY_SITE_ID" --dir build
