#!/bin/bash
cd /downloads/souqna
while true; do node server.js >> server.log 2>&1; sleep 2; done
