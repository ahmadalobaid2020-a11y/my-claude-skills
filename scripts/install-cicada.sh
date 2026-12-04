#!/usr/bin/env bash
# Cicada (wquguru/cicada): live bilingual subtitles, meeting notes and interpreting for whatever the computer plays.
# Installs the newest Linux build into ~/.local (no sudo) on an Ubuntu 22.04 / 24.04 desktop, x86_64 or arm64.
# It is a desktop app: it needs GTK 3 and a sound server, and an AI service key (Ling, OpenRouter, ...) once opened.
#   scripts/install-cicada.sh            install or update
#   scripts/install-cicada.sh --remove   uninstall
set -e
repo=https://github.com/wquguru/cicada

if [ "$1" = "--remove" ]; then
  [ -x ~/.local/lib/cicada/bin/cicada ] || { echo "Cicada is not installed."; exit 0; }
  tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
  v=$(cat ~/.local/lib/cicada/VERSION)
  curl -fsSL -o "$tmp/c.tar.gz" "$repo/releases/download/v$v/Cicada-$v-Linux.tar.gz"
  tar xzf "$tmp/c.tar.gz" -C "$tmp" && exec "$tmp/cicada-linux/install.sh" --remove
fi

missing=""
python3 -c 'import gi; gi.require_version("Gtk", "3.0"); from gi.repository import Gtk' 2>/dev/null \
  || missing="$missing python3-gi gir1.2-gtk-3.0"
python3 -c 'import ctypes.util, sys; sys.exit(0 if ctypes.util.find_library("pulse-simple") else 1)' 2>/dev/null \
  || missing="$missing libpulse0"
if [ -n "$missing" ]; then
  echo "Cicada needs a desktop with:$missing  (sudo apt install$missing)"
  exit 1
fi

tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
# A release carries only the platforms that changed, so walk the tags from the newest to the first one with a Linux build.
for tag in $(git ls-remote --tags --refs "$repo" | sed 's#.*refs/tags/##' | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' | sort -rV); do
  name="Cicada-${tag#v}-Linux.tar.gz"
  curl -fsSL -o "$tmp/checksums.txt" "$repo/releases/download/$tag/checksums.txt" || continue
  want=$(awk -v n="$name" '{ f = $2; sub(/^\*/, "", f) } f == n { print $1 }' "$tmp/checksums.txt")
  [ -n "$want" ] && break
done
[ -n "$want" ] || { echo "No Cicada release with a Linux build was found."; exit 1; }

if [ "$(cat ~/.local/lib/cicada/VERSION 2>/dev/null)" = "${tag#v}" ]; then
  echo "Cicada ${tag#v} is already installed."
  exit 0
fi
curl -fsSL -o "$tmp/$name" "$repo/releases/download/$tag/$name"
got=$(sha256sum "$tmp/$name" | cut -d' ' -f1)
[ "$got" = "$want" ] || { echo "Checksum mismatch for $name: not installing."; exit 1; }
tar xzf "$tmp/$name" -C "$tmp"
"$tmp/cicada-linux/install.sh"
