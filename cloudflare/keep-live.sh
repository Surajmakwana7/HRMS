#!/bin/sh
# Keeps the public link up: no idle sleep on this Mac, and the tunnel restarts if it stops.
# Start: nohup ./keep-live.sh > ~/Library/Logs/ehr-tunnel.log 2>&1 &
# Stop:  pkill -f keep-live.sh; pkill -f 'tunnel run ehr'
cd "$(dirname "$0")" || exit 1
caffeinate -is -w $$ &
while true; do
  npx wrangler tunnel run ehr
  echo "$(date) tunnel stopped, starting again in 5 s"
  sleep 5
done
