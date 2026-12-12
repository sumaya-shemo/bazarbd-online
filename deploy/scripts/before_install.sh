#!/bin/bash
set -e
# Node 20 + CodeDeploy agent come from the Launch Template user-data; just make sure of the extras.
command -v node >/dev/null 2>&1 || { echo "node not installed" >&2; exit 1; }
command -v mysql >/dev/null 2>&1 || dnf install -y mariadb105
id bazar >/dev/null 2>&1 || useradd --system --home /opt/bazarbd --shell /sbin/nologin bazar
mkdir -p /opt/bazarbd/backend
