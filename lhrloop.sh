#!/bin/bash
cd /downloads/souqna
while true; do
  ssh -o StrictHostKeyChecking=no -o ServerAliveInterval=20 -o ExitOnForwardFailure=yes -R 80:localhost:3000 nokey@localhost.run > tunnel.log 2>&1
  sleep 5
done
