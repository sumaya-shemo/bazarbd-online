#!/bin/bash
for i in $(seq 1 15); do
  if curl -fs http://localhost:3000/health >/dev/null; then exit 0; fi
  sleep 2
done
echo "health check failed" >&2
exit 1
