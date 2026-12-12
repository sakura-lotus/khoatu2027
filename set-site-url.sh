#!/bin/sh
# Usage: ./set-site-url.sh https://account.github.io/repo/
# Replaces the placeholder site URL used by the social preview (Open Graph) tags.
set -e
[ -n "$1" ] || { echo "Usage: $0 https://account.github.io/repo/" >&2; exit 1; }
URL="$1"
case "$URL" in */) ;; *) URL="$URL/" ;; esac
for f in index.html register.html; do
  sed "s#https://YOUR-ACCOUNT.github.io/YOUR-REPO/#$URL#g" "$f" > "$f.tmp" && mv "$f.tmp" "$f"
done
echo "Site URL set to $URL"
