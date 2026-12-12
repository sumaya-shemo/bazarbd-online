#!/bin/bash
set -euo pipefail
cd /opt/bazarbd
npm ci --omit=dev

# Secrets are NOT baked into the image or repo. Pull them from SSM at deploy time.
REGION=$(curl -s -H "X-aws-ec2-metadata-token: $(curl -s -X PUT http://169.254.169.254/latest/api/token -H 'X-aws-ec2-metadata-token-ttl-seconds: 60')" http://169.254.169.254/latest/meta-data/placement/region)
get() { aws ssm get-parameter --region "$REGION" --name "/bazarbd/$1" --with-decryption --query Parameter.Value --output text; }
cat > /etc/bazarbd.env <<ENV
PORT=3000
DB_HOST=$(get db_host)
DB_USER=$(get db_user)
DB_PASSWORD=$(get db_password)
DB_NAME=$(get db_name)
ENV
chmod 600 /etc/bazarbd.env

cat > /etc/systemd/system/bazarbd.service <<UNIT
[Unit]
Description=BazarBD API
After=network.target

[Service]
WorkingDirectory=/opt/bazarbd
EnvironmentFile=/etc/bazarbd.env
ExecStart=/usr/bin/node server.js
Restart=always
User=root

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable bazarbd
