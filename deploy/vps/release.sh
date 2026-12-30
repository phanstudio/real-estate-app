#!/usr/bin/env bash
# Static-only release after the one-time sudo installer has created the vhost.
set -euo pipefail
: "${RELEASE_SHA:?Set RELEASE_SHA}"
[[ "$RELEASE_SHA" =~ ^[a-f0-9]{40}$ ]] || exit 1
root=/var/www/jajarent-web
[[ -L "$root/current" && -s "$root/releases/$RELEASE_SHA/index.html" ]] || exit 1
exec 9>"$root/deployment.lock"
flock -n 9 || { echo 'Another website deployment is running.' >&2; exit 1; }
previous=$(readlink "$root/current")
ln -s "$root/releases/$RELEASE_SHA" "$root/current.next.$$"
mv -Tf "$root/current.next.$$" "$root/current"
if ! curl -fsS https://jajarent.com/ >/dev/null || ! curl -fsS https://jajarent.com/api/v1/app/config >/dev/null; then
    ln -s "$previous" "$root/current.rollback.$$"
    mv -Tf "$root/current.rollback.$$" "$root/current"
    echo 'Website health failed; previous static release restored.' >&2
    exit 1
fi
echo "Website release active: $RELEASE_SHA"
