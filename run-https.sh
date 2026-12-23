#!/usr/bin/env bash
# Serve SURHRMS over TLS, which is the only way the microphone works.
#
# Chrome removes navigator.mediaDevices entirely on a plain-HTTP page served
# from anything but localhost -- there is no permission to grant and no
# prompt to accept, the API is simply absent. A secure context is required,
# so AskHR's voice input needs this script rather than the HTTP one.
#
# The certificate is self-signed, so each person clicks through a warning
# once per browser. That is the cost of not running a real CA on a LAN.
set -euo pipefail
cd "$(dirname "$0")"

HOST_IP="${HOST_IP:-192.168.1.179}"
CERT="$PWD/certs/surhrms-cert.pem"
KEY="$PWD/certs/surhrms-key.pem"

if [ ! -f "$CERT" ]; then
  echo "No certificate yet; generating one for $HOST_IP"
  mkdir -p certs
  openssl req -x509 -newkey rsa:2048 -nodes -days 825 \
    -keyout "$KEY" -out "$CERT" \
    -subj "/CN=$HOST_IP/O=SURHRMS LAN" \
    -addext "subjectAltName=IP:$HOST_IP,IP:127.0.0.1,DNS:localhost"
fi

cleanup() { kill 0 2>/dev/null || true; }
trap cleanup EXIT INT TERM

( cd backend && exec ../.venv/bin/python manage.py runserver_plus \
    "0.0.0.0:8443" --cert-file "$CERT" --key-file "$KEY" ) &

( cd frontend && HTTPS=true \
    SSL_CRT_FILE="$CERT" SSL_KEY_FILE="$KEY" \
    PORT=3443 BROWSER=none \
    REACT_APP_API="https://$HOST_IP:8443/api" \
    exec npx react-scripts start ) &

cat <<MSG

  SURHRMS over TLS
    app : https://$HOST_IP:3443
    api : https://$HOST_IP:8443/api

  The certificate is self-signed. The first time, each person must open
  BOTH links and click through the warning -- the API one too, or its
  requests fail silently with nothing in the console.

  The plain HTTP setup on :3100 keeps working; use it when you do not
  need the microphone.

MSG
wait
