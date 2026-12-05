#!/bin/bash
cd /downloads/souqna
while true; do
  bin/cloudflared tunnel --no-autoupdate --url http://localhost:3000 > cf.log 2>&1
  sleep 20
done
