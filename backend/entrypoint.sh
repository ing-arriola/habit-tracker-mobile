#!/bin/sh
set -eu

# Render (and any other host) sets PORT. 8000 is only a local default.
port="${PORT:-8000}"

attempts=0
until alembic upgrade head; do
  attempts=$((attempts + 1))
  if [ "$attempts" -ge 12 ]; then
    echo "Database did not become ready in time." >&2
    exit 1
  fi
  echo "Waiting for the database to wake..."
  sleep 3
done

# One worker. A second process does not fit comfortably in 512 MB.
exec uvicorn app.main:app --host 0.0.0.0 --port "$port" --workers 1 --timeout-keep-alive 5 --proxy-headers
