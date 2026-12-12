#!/bin/bash
# Fail the deployment (and trigger rollback) unless /health answers 200
for i in $(seq 1 20); do
  if curl -fsS http://localhost:3000/health >/dev/null; then
    echo "Service healthy"; exit 0
  fi
  sleep 3
done
echo "Service failed health check" >&2
exit 1
