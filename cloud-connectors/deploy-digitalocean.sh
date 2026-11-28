#!/bin/bash
echo "Deploying to DigitalOcean..."
cd "$(dirname "$0")/../dashboard"
npm run build
rsync -avz --delete -e "ssh -i $VPS_SSH_KEY_PATH" build/ $VPS_USER@$VPS_HOST:/var/www/hermes/
ssh -i "$VPS_SSH_KEY_PATH" $VPS_USER@$VPS_HOST "pkill -f 'serve' 2>/dev/null; cd /var/www/hermes && npx serve -s . -l 3000 &"
echo "Live at http://$VPS_HOST:3000"
