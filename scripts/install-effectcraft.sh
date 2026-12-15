#!/usr/bin/env bash
# EffectCraft (storytold/effectcraft, MIT OR Apache-2.0): an open-source motion graphics and compositing app
# (layers, keyframes, effects, 3D cameras, render queue) that Claude can drive through its own MCP server.
# Installs the newest stable Linux build into ~/.local (no sudo), x86_64 or arm64, after checking its SHA-256,
# then installs two skills and registers the `effectcraft` MCP server with Claude Code.
#   scripts/install-effectcraft.sh            install or update
#   scripts/install-effectcraft.sh --remove   uninstall
# The app is alpha software. Without a desktop only `effectcraft-cli` is of use (headless projects and renders).
set -e
repo=https://github.com/storytold/effectcraft
lib=~/.local/lib/effectcraft

if [ "$1" = "--remove" ]; then
  rm -rf "$lib" ~/.local/bin/effectcraft ~/.local/bin/effectcraft-cli ~/.claude/skills/effectcraft \
    ~/.claude/skills/effectcraft-motion ~/.local/share/applications/ai.storyteller.effectcraft.desktop
  find ~/.local/share/icons/hicolor -name 'ai.storyteller.effectcraft.*' -delete 2>/dev/null || true
  if command -v claude >/dev/null; then claude mcp remove effectcraft --scope user >/dev/null 2>&1 || true; fi
  echo "EffectCraft removed."
  exit 0
fi

case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) arch=x86_64 ;;
  Linux-aarch64 | Linux-arm64) arch=aarch64 ;;
  *) echo "EffectCraft: this script covers Linux x86_64 and arm64. Windows: scripts/install-effectcraft.ps1; Mac: $repo/releases"; exit 1 ;;
esac

tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
# Stable releases are tagged vX.Y.Z; the nightly tags carry a suffix and are left out.
tag=$(git ls-remote --tags --refs "$repo" | sed 's#.*refs/tags/##' | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' | sort -rV | head -1)
[ -n "$tag" ] || { echo "EffectCraft: no stable release found."; exit 1; }
ver=${tag#v}

if [ "$(cat "$lib/VERSION" 2>/dev/null)" != "$ver" ]; then
  name="effectcraft-$ver-linux-$arch.tar.gz"
  curl -fsSL -o "$tmp/SHA256SUMS.txt" "$repo/releases/download/$tag/SHA256SUMS.txt"
  want=$(awk -v n="$name" '{ f = $2; sub(/^\*/, "", f) } f == n { print $1 }' "$tmp/SHA256SUMS.txt")
  [ -n "$want" ] || { echo "EffectCraft $ver has no $name."; exit 1; }
  curl -fsSL -o "$tmp/$name" "$repo/releases/download/$tag/$name"
  got=$(sha256sum "$tmp/$name" | cut -d' ' -f1)
  [ "$got" = "$want" ] || { echo "Checksum mismatch for $name: not installing."; exit 1; }
  tar xzf "$tmp/$name" -C "$tmp"
  rm -rf "$lib" && mkdir -p ~/.local/lib ~/.local/bin ~/.local/share
  mv "$tmp/effectcraft-$ver-linux-$arch" "$lib"
  echo "$ver" > "$lib/VERSION"
  ln -sf "$lib/bin/effectcraft" "$lib/bin/effectcraft-cli" ~/.local/bin/
  # Menu entry and icons, for a desktop session.
  cp -r "$lib/share/applications" "$lib/share/icons" ~/.local/share/
  echo "EffectCraft $ver installed in $lib."
else
  echo "EffectCraft $ver is already installed."
fi

# Skills: the maker's own short `effectcraft` skill (which MCP tools to call, in what order), and the community
# `effectcraft-motion` skill (dnviti/artcraft-skills, MIT): motion design guidance, recipes and a command catalog.
mkdir -p ~/.claude/skills
if git clone -q --depth 1 --filter=blob:none --sparse "$repo.git" "$tmp/src" \
  && git -C "$tmp/src" sparse-checkout set .opencode/skills/effectcraft 2>/dev/null \
  && [ -f "$tmp/src/.opencode/skills/effectcraft/SKILL.md" ]; then
  rm -rf ~/.claude/skills/effectcraft
  cp -r "$tmp/src/.opencode/skills/effectcraft" ~/.claude/skills/effectcraft
else
  echo "could not fetch the effectcraft skill: skipping"
fi
if git clone -q --depth 1 https://github.com/dnviti/artcraft-skills.git "$tmp/artcraft-skills" \
  && [ -d "$tmp/artcraft-skills/skills/effectcraft-motion" ]; then
  rm -rf ~/.claude/skills/effectcraft-motion
  cp -r "$tmp/artcraft-skills/skills/effectcraft-motion" ~/.claude/skills/effectcraft-motion
  cp "$tmp/artcraft-skills/LICENSE" ~/.claude/skills/effectcraft-motion/
else
  echo "could not clone dnviti/artcraft-skills: skipping effectcraft-motion"
fi

# MCP server: `effectcraft-cli mcp` over stdio. It drives the open EffectCraft window when the app's agent setting
# allows it, and otherwise works without a window. Files are read and written only inside EffectCraft's agent folders.
if command -v claude >/dev/null && ! claude mcp get effectcraft >/dev/null 2>&1; then
  claude mcp add effectcraft --scope user -- "$HOME/.local/bin/effectcraft-cli" mcp \
    || echo "effectcraft MCP registration failed: skipping"
fi
