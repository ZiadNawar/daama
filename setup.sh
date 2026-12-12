#!/bin/sh
# One-command local setup for macOS/Linux: creates .env if missing, then starts Daama.
# Usage: ./setup.sh            (create .env if needed, build + start)
#        ./setup.sh --env-only (only create .env if needed)
set -eu
cd "$(dirname "$0")"

password() {
    head -c 512 /dev/urandom | tr -dc 'A-Za-z0-9!#%+.:=-' | head -c "$1"
}

if [ -f .env ]; then
    echo ".env already exists - keeping it."
else
    staff_password=$(password 20)
    {
        echo "DAAMA_PORT=8080"
        echo "DAAMA_STAFF_USER=admin"
        echo "DAAMA_STAFF_PASSWORD='$staff_password'"
        echo "DAAMA_DB_PASSWORD='$(password 24)'"
        echo "DAAMA_DB_ADMIN_PASSWORD='$(password 24)'"
    } > .env
    echo "Created .env with generated passwords."
    echo "Staff login:  admin / $staff_password"
    echo "Keep .env private - it contains your login and database passwords."
fi

[ "${1:-}" = "--env-only" ] && exit 0

docker compose up --build -d --wait
echo ""
echo "Daama is running at http://localhost:8080"
echo "Sign in with the staff credentials from .env"
