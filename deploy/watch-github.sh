#!/usr/bin/env bash
set -euo pipefail

# Runs on the EC2 instance from a systemd timer. It needs outbound HTTPS only.
root=/home/ubuntu/kartik-xp
repo="$root/source"
mkdir -p "$root/uploads" "$root/releases"
if [[ ! -d "$repo/.git" ]]; then
  git clone --quiet --depth 1 --single-branch --branch main \
    https://github.com/KartikSakhuja02/portfolio-website.git "$repo"
fi
git -C "$repo" fetch --quiet --depth 1 origin main
sha="$(git -C "$repo" rev-parse FETCH_HEAD)"
current="$(readlink -f "$root/site")"
if [[ "$current" == "$root/releases/$sha-"* ]]; then
  exit 0
fi

run_id="$(date -u +%Y%m%d%H%M%S)"
archive="$root/uploads/$sha-$run_id.tgz"
git -C "$repo" archive --format=tar "FETCH_HEAD:site" | gzip > "$archive"
git -C "$repo" show "FETCH_HEAD:deploy/ec2-release.sh" | bash -s -- "$sha" "$run_id"
