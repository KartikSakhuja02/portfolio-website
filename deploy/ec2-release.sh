#!/usr/bin/env bash
set -euo pipefail

# Called by GitHub Actions after it uploads the archive. Production data and
# credentials stay in /var/lib/kartik-xp and /etc/kartik-xp.env.
sha="${1:?missing commit SHA}"
run_id="${2:?missing run ID}"
[[ "$sha" =~ ^[0-9a-f]{40}$ ]] || { echo 'Invalid commit SHA' >&2; exit 2; }
[[ "$run_id" =~ ^[0-9]+$ ]] || { echo 'Invalid run ID' >&2; exit 2; }

root=/home/ubuntu/kartik-xp
archive="$root/uploads/$sha-$run_id.tgz"
release="$root/releases/$sha-$run_id"
site_link="$root/site"
mkdir -p "$root/releases"
[[ -f "$archive" && ! -e "$release" ]] || { echo 'Archive missing or release already exists' >&2; exit 2; }
mkdir "$release"
tar -xzf "$archive" -C "$release"
(cd "$release" && npm ci --omit=dev)
test -f "$release/server.mjs"

# Preserve the site's current directory on the first GitHub deployment.
if [[ -d "$site_link" && ! -L "$site_link" ]]; then
  legacy="$root/releases/pre-github-$(date +%Y%m%d%H%M%S)"
  mv "$site_link" "$legacy"
  ln -s "$legacy" "$site_link"
fi
previous="$(readlink -f "$site_link")"
test -d "$previous"
ln -s "$release" "$root/site.next"
mv -Tf "$root/site.next" "$site_link"

healthy=false
if sudo systemctl restart kartik-xp; then
  for attempt in {1..15}; do
    if curl --max-time 3 -fsS http://127.0.0.1:7500/api/site >/dev/null; then
      healthy=true
      break
    fi
    sleep 1
  done
fi

if [[ "$healthy" != true ]]; then
  echo 'Health check failed; restoring previous release' >&2
  ln -s "$previous" "$root/site.next"
  mv -Tf "$root/site.next" "$site_link"
  sudo systemctl restart kartik-xp
  exit 1
fi
rm -f "$archive"
echo "Deployed $sha"
