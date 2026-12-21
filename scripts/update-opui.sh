#!/usr/bin/env bash
set -euo pipefail

branch="${1:-feat/new-components-and-fixes}"
root="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

git clone --quiet --depth 1 --branch "$branch" https://github.com/felix-bohlin/ui "$tmp/ui"
sha="$(git -C "$tmp/ui" rev-parse --short HEAD)"
(cd "$tmp/ui/packages/opui" && npm pack --silent --ignore-scripts --pack-destination "$tmp" >/dev/null)

mkdir -p "$root/vendor"
cp "$tmp"/opui-css-*.tgz "$root/vendor/opui-css.tgz"
printf '%s %s\n' "$branch" "$sha" > "$root/vendor/opui-css.version"

cd "$root"
pnpm install
echo "opui-css from $branch @ $sha"
