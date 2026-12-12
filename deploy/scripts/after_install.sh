#!/bin/bash
set -euo pipefail
cd /opt/bazarbd/backend
npm install --omit=dev --no-audit --no-fund

# Secrets come from SSM Parameter Store (created by Terraform), not from the repo or the AMI.
TOKEN=$(curl -s -X PUT http://169.254.169.254/latest/api/token -H 'X-aws-ec2-metadata-token-ttl-seconds: 60')
REGION=$(curl -s -H "X-aws-ec2-metadata-token: $TOKEN" http://169.254.169.254/latest/meta-data/placement/region)
get() { aws ssm get-parameter --region "$REGION" --name "/bazarbd/$1" --with-decryption --query Parameter.Value --output text; }

umask 077
cat > /etc/bazarbd.env <<ENV
PORT=3000
DB_HOST=$(get db_host)
DB_USER=$(get db_user)
DB_PASSWORD=$(get db_password)
DB_NAME=$(get db_name)
ENV
chown root:bazar /etc/bazarbd.env
chmod 640 /etc/bazarbd.env

# Create tables + seed data on the very first deployment only (idempotent)
set -a; . /etc/bazarbd.env; set +a
/opt/bazarbd/database/init.sh

chown -R bazar:bazar /opt/bazarbd
systemctl daemon-reload
systemctl enable bazarbd-backend
