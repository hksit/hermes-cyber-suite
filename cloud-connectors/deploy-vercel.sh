#!/bin/bash
echo "Deploying to Vercel..."
command -v vercel &>/dev/null || npm install -g vercel
cd "$(dirname "$0")/../dashboard"
npm run build
vercel --prod --token "$VERCEL_TOKEN"
