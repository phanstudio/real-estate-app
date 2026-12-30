#!/usr/bin/env bash
# Run only after pointing both website names to the VPS.
set -euo pipefail
[[ $(id -u) == 0 ]] || { echo 'Run with sudo.' >&2; exit 1; }
stage=$(cd "$(dirname "$0")" && pwd)
[[ -s "$stage/dist/index.html" && -s "$stage/nginx.conf" ]] || { echo 'Missing built website or nginx.conf.' >&2; exit 1; }
sha=$(cat "$stage/release-sha.txt")
[[ "$sha" =~ ^[a-f0-9]{40}$ ]] || exit 1
for host in jajarent.com www.jajarent.com; do
    ips=$(getent ahostsv4 "$host" | awk '{print $1}' | sort -u)
    [[ "$ips" == '104.207.66.64' ]] || { echo "Set $host DNS to 104.207.66.64 first; currently $ips" >&2; exit 1; }
done
curl -fsS http://127.0.0.1:8080/health/ready | grep -qx Healthy
root=/var/www/jajarent-web
install -d -m 755 -o jajaadmin -g jajaadmin "$root" "$root/releases" "$root/releases/$sha"
cp -a "$stage/dist/." "$root/releases/$sha/"
chown -R jajaadmin:jajaadmin "$root/releases/$sha"
find "$root/releases/$sha" -type d -exec chmod 755 {} +
find "$root/releases/$sha" -type f -exec chmod 644 {} +
[[ ! -e "$root/current" || -L "$root/current" ]] || { echo 'Refusing to replace non-symlink current.' >&2; exit 1; }
previous=$(readlink "$root/current" || true)
ln -sfn "$root/releases/$sha" "$root/current.next"
mv -Tf "$root/current.next" "$root/current"
config=/etc/nginx/sites-available/jajarent-web
# Do not overwrite an existing Certbot-managed TLS vhost on repeat installs.
new_config=false
if [[ ! -e "$config" ]]; then
    install -m 644 "$stage/nginx.conf" "$config"
    new_config=true
fi
ln -sfn "$config" /etc/nginx/sites-enabled/jajarent-web
if ! nginx -t; then
    if $new_config; then rm -f /etc/nginx/sites-enabled/jajarent-web "$config"; fi
    if [[ -n "$previous" ]]; then ln -sfn "$previous" "$root/current"; fi
    exit 1
fi
systemctl reload nginx
certbot --nginx --non-interactive --redirect -d jajarent.com -d www.jajarent.com
curl -fsS https://jajarent.com/ >/dev/null
curl -fsS https://jajarent.com/api/v1/app/config >/dev/null
curl -fsS https://api.jajarent.com/health/ready | grep -qx Healthy
echo "Website installed at https://jajarent.com; existing API remains healthy. Release $sha"
