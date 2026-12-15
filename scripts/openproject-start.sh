#!/usr/bin/env bash
# Starts OpenProject (opf/openproject, GPL-3.0): open-source project management with tasks, Gantt charts,
# boards and time tracking, a free stand-in for Asana that runs on your own computer or server.
#
#   scripts/openproject-start.sh            start it (first run downloads the image, several GB)
#   scripts/openproject-start.sh stop       stop it; the data stays
#
# Then open http://localhost:8080 (the first start takes a few minutes) and sign in as admin / admin;
# OpenProject asks for a new password at once. Needs Docker. This is the all-in-one container from
# OpenProject's own guide, served over plain HTTP on this machine: before putting it on the internet,
# follow their production guide (a reverse proxy with HTTPS and your real host name).
#
# Data lives in ~/openproject/{pgdata,assets}; the secret key in ~/openproject/secret_key_base is made once
# and must stay the same, otherwise sessions and encrypted data become unreadable. Port: OPENPROJECT_PORT (8080).
set -e
command -v docker >/dev/null || { echo "Docker was not found. Install Docker, then run this again."; exit 1; }
if [ "${1:-}" = stop ]; then docker stop openproject; exit 0; fi
dir="$HOME/openproject"
port="${OPENPROJECT_PORT:-8080}"
mkdir -p "$dir/pgdata" "$dir/assets"
if [ ! -s "$dir/secret_key_base" ]; then
  (umask 077 && openssl rand -hex 64 > "$dir/secret_key_base")
fi
if docker container inspect openproject >/dev/null 2>&1; then
  docker start openproject >/dev/null
else
  docker run -d -t -p "$port:80" --name openproject \
    -e SECRET_KEY_BASE="$(cat "$dir/secret_key_base")" \
    -e OPENPROJECT_HOST__NAME="localhost:$port" \
    -e OPENPROJECT_HTTPS=false \
    -e OPENPROJECT_DEFAULT__LANGUAGE="${OPENPROJECT_LANGUAGE:-en}" \
    -v "$dir/pgdata:/var/openproject/pgdata" \
    -v "$dir/assets:/var/openproject/assets" \
    openproject/openproject:18 >/dev/null
fi
echo "OpenProject is starting: http://localhost:$port (the first start takes a few minutes)"
