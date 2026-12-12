#!/bin/bash
# Runs the OLD version's stop script; must not fail if the service doesn't exist yet
systemctl stop bazarbd-backend 2>/dev/null || true
exit 0
