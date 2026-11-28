#!/bin/bash
echo "Deploying to AWS/VPS via SSH..."
cd "$(dirname "$0")/../dashboard"
npm run build
rsync -avz --delete -e "ssh -i $VPS_SSH_KEY_PATH" build/ $VPS_USER@$VPS_HOST:/var/www/hermes/
ssh -i "$VPS_SSH_KEY_PATH" $VPS_USER@$VPS_HOST "cd /var/www/hermes && npx serve -s . -l $VPS_PORT &"
echo "Live at http://$VPS_HOST:$VPS_PORT"
