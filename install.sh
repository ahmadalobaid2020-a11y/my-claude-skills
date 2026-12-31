#!/usr/bin/env bash
# Copy every skill in skills/ into ~/.claude/skills and install their dependencies.
set -e
cd "$(dirname "$0")"
mkdir -p ~/.claude/skills
cp -r skills/* ~/.claude/skills/
pip install -q --break-system-packages faster-whisper yt-dlp
# Anthropic's official skills (anthropics/skills): docx, pdf, pptx, xlsx, skill-creator, ...
tmp=$(mktemp -d)
if git clone -q --depth 1 https://github.com/anthropics/skills.git "$tmp/anthropic-skills"; then
  cp -r "$tmp"/anthropic-skills/skills/* ~/.claude/skills/
  pip install -q --break-system-packages \
    -r "$tmp/anthropic-skills/skills/slack-gif-creator/requirements.txt" \
    -r "$tmp/anthropic-skills/skills/mcp-builder/scripts/requirements.txt" || true
else
  echo "could not clone anthropics/skills: skipping"
fi
# SallyRS/video-director, installed as video-director-sally (designly's video-director keeps the plain name)
if git clone -q --depth 1 https://github.com/SallyRS/video-director.git "$tmp/sally-vd"; then
  rm -rf ~/.claude/skills/video-director-sally
  cp -r "$tmp/sally-vd/skills/video-director" ~/.claude/skills/video-director-sally
  sed -i '0,/^name: video-director$/s//name: video-director-sally/' ~/.claude/skills/video-director-sally/SKILL.md
else
  echo "could not clone SallyRS/video-director: skipping"
fi
# uv (astral-sh/uv): the Python package manager most installs below use. Installed from PyPI when missing.
command -v uv >/dev/null || pip install -q --break-system-packages uv || echo "uv install failed: the uv steps below are skipped"
# earshot (Leonxlnx/earshot): lets the agent listen to audio. CPU-only PyTorch, ~1.1 GB of models.
if command -v uv >/dev/null; then
  uv tool install -q "earshot[mcp,llm] @ git+https://github.com/Leonxlnx/earshot" \
    --index https://download.pytorch.org/whl/cpu --index-strategy unsafe-best-match \
    || echo "earshot install failed: skipping"
  if command -v earshot >/dev/null || [ -x ~/.local/bin/earshot ]; then
    PATH="$HOME/.local/bin:$PATH"
    HF_HUB_DISABLE_XET=1 earshot doctor --fetch >/dev/null 2>&1 || echo "earshot model download failed: run 'HF_HUB_DISABLE_XET=1 earshot doctor --fetch'"
    if git clone -q --depth 1 https://github.com/Leonxlnx/earshot.git "$tmp/earshot"; then
      rm -rf ~/.claude/skills/earshot
      cp -r "$tmp/earshot/skills/earshot" ~/.claude/skills/earshot
    fi
    if command -v claude >/dev/null && ! claude mcp get earshot >/dev/null 2>&1; then
      claude mcp add earshot --scope user -e EARSHOT_THREADS=3 -e HF_HUB_DISABLE_XET=1 \
        -- "$HOME/.local/bin/earshot" mcp || echo "earshot MCP registration failed: skipping"
    fi
  fi
else
  echo "uv not found: skipping earshot"
fi
# VoiceStudio (debpalash/VoiceStudio): local TTS, voice cloning, dubbing and transcription.
# Headless CPU backend in ~/VoiceStudio; start it with scripts/voicestudio-start.sh. Models download on request.
if command -v uv >/dev/null && { command -v bun >/dev/null || [ -x ~/.bun/bin/bun ]; }; then
  PATH="$HOME/.bun/bin:$PATH"
  if [ ! -d ~/VoiceStudio/.git ]; then
    git clone -q --depth 1 https://github.com/debpalash/VoiceStudio.git ~/VoiceStudio || echo "could not clone VoiceStudio"
  fi
  if [ -d ~/VoiceStudio ]; then
    (cd ~/VoiceStudio && OMNIVOICE_TORCH_VARIANT=cpu OMNIVOICE_DEVICE=cpu UV_HTTP_TIMEOUT=300 bun run setup:api >/dev/null) \
      || echo "VoiceStudio backend setup failed: skipping"
    if command -v skills >/dev/null; then
      skills add debpalash/VoiceStudio --skill voicestudio -g -y || echo "voicestudio skill install failed"
    fi
    if command -v claude >/dev/null && ! claude mcp get voicestudio >/dev/null 2>&1; then
      claude mcp add --transport http voicestudio http://127.0.0.1:3900/mcp --scope user || echo "voicestudio MCP registration failed"
    fi
  fi
else
  echo "uv or bun not found: skipping VoiceStudio"
fi
# Mimvox (tarpetos/mimvox): clone your own voice locally and speak text with it in 70 languages. Free for personal use
# only (PolyForm Noncommercial); paid work needs its commercial licence. Only the package (mimvox-server, mimvox-mcp)
# is installed here; scripts/mimvox-start.sh sets up the ~7.6 GB CPU runtime on first use and starts the server.
MIMVOX_VERSION=0.13.3
if [ "$(uname -sm)" = "Linux x86_64" ] && command -v apt-get >/dev/null; then
  if [ "$(dpkg-query -W -f='${Version}' mimvox 2>/dev/null)" != "$MIMVOX_VERSION" ]; then
    if curl -fsSL --retry 3 -o "$tmp/mimvox.deb" \
      "https://github.com/tarpetos/mimvox/releases/download/v$MIMVOX_VERSION/mimvox_${MIMVOX_VERSION}_amd64.deb"; then
      apt-get install -y "$tmp/mimvox.deb" >/dev/null 2>&1 || echo "mimvox package install failed: skipping"
    else
      echo "could not download the mimvox package: skipping"
    fi
  fi
  if command -v mimvox-mcp >/dev/null && command -v claude >/dev/null && ! claude mcp get mimvox >/dev/null 2>&1; then
    claude mcp add mimvox --scope user -- "$(command -v mimvox-mcp)" || echo "mimvox MCP registration failed"
  fi
else
  echo "not Linux x64 with apt: skipping Mimvox"
fi
# bang-motion (bangtutorial/bang-motion): cinematic HTML + GSAP motion graphics (openers, promos, explainers).
# puppeteer is for its snap.mjs / export-frames.mjs; an existing Playwright Chromium is reused instead of a download.
if git clone -q --depth 1 https://github.com/bangtutorial/bang-motion.git "$tmp/bang-motion"; then
  rm -rf ~/.claude/skills/bang-motion && mkdir -p ~/.claude/skills/bang-motion
  (cd "$tmp/bang-motion" && cp -r SKILL.md LICENSE references assets scripts ~/.claude/skills/bang-motion/)
  if command -v npm >/dev/null; then
    (cd ~/.claude/skills/bang-motion && { [ ! -x /opt/pw-browsers/chromium ] || export PUPPETEER_SKIP_DOWNLOAD=1; } \
      && npm install --silent --no-save puppeteer) || echo "bang-motion: puppeteer install failed (frame capture and MP4 export unavailable)"
  fi
else
  echo "could not clone bangtutorial/bang-motion: skipping"
fi
# HandDraw-Skill (ToBeWin/HandDraw-Skill): hand-drawn / whiteboard explainer MP4s from a JSON DSL, rendered with Remotion.
# Built in place (~310 MB with node_modules); .venv holds edge-tts for optional narration.
if command -v npm >/dev/null && git clone -q --depth 1 https://github.com/ToBeWin/HandDraw-Skill.git "$tmp/handdraw"; then
  rm -rf "$tmp/handdraw/.git" ~/.claude/skills/handdraw-skill
  cp -r "$tmp/handdraw" ~/.claude/skills/handdraw-skill
  (
    cd ~/.claude/skills/handdraw-skill && npm install --silent && npm run build >/dev/null
    if command -v uv >/dev/null; then uv venv -q .venv && uv pip install -q --python .venv/bin/python -r packages/audio/requirements.txt
    else python3 -m venv .venv && .venv/bin/pip install -q -r packages/audio/requirements.txt; fi
    # Remotion downloads Chrome Headless Shell from remotion.media on first render. Where a Playwright
    # headless shell is already installed (Claude Code cloud containers), use that one instead.
    pw=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64 2>/dev/null | tail -1)
    if [ -n "$pw" ]; then
      d=node_modules/.remotion/chrome-headless-shell
      mkdir -p $d/linux64 && ln -sfn "$pw" $d/linux64/chrome-headless-shell-linux64
      sed -n "s/^exports.TESTED_VERSION = '\(.*\)';/\1/p" node_modules/@remotion/renderer/dist/browser/get-chrome-download-url.js > $d/VERSION
    fi
  ) || echo "handdraw-skill setup failed: run 'npm install && npm run build' in ~/.claude/skills/handdraw-skill"
else
  echo "npm missing or could not clone ToBeWin/HandDraw-Skill: skipping"
fi
# huashu-art-motion (alchaincyf/huashu-art-motion): art-style animation in code (36 painting styles, explainer grammars).
# Renders with uv + Playwright Chromium + ffmpeg; skill text is in Chinese. Installed whole (~74 MB), minus git metadata.
if git clone -q --depth 1 https://github.com/alchaincyf/huashu-art-motion.git "$tmp/huashu-art-motion"; then
  rm -rf "$tmp/huashu-art-motion/.git" "$tmp/huashu-art-motion/.github" ~/.claude/skills/huashu-art-motion
  cp -r "$tmp/huashu-art-motion" ~/.claude/skills/huashu-art-motion
  # A Chromium already provided through PLAYWRIGHT_BROWSERS_PATH is reused (pin playwright to its version when rendering).
  if command -v uv >/dev/null && ! ls "${PLAYWRIGHT_BROWSERS_PATH:-$HOME/.cache/ms-playwright}"/chromium-* >/dev/null 2>&1; then
    uv run -q --with playwright playwright install chromium || echo "huashu-art-motion: Chromium install failed: run 'uv run --with playwright playwright install chromium'"
  fi
else
  echo "could not clone alchaincyf/huashu-art-motion: skipping"
fi
# claude-drawing (cloveric/claude-drawing-skill): Claude paints pictures in code, no image model and no API key
# (83 styles, numpy + Pillow, optional step-by-step GIF). Skill text is in Chinese. Installed without the example
# images and GIFs (~150 MB); the example scripts stay. Upstream names the skill "claude绘图" and gives it a 66 KB
# description, which would be loaded into every session, so both are replaced here.
if git clone -q --depth 1 https://github.com/cloveric/claude-drawing-skill.git "$tmp/claude-drawing"; then
  rm -rf "$tmp/claude-drawing/.git" ~/.claude/skills/claude-drawing
  find "$tmp/claude-drawing/examples" -type f ! -name '*.py' -delete
  cp -r "$tmp/claude-drawing" ~/.claude/skills/claude-drawing
  sed -i -e '0,/^name: .*/s//name: claude-drawing/' \
    -e '0,/^description: .*/s//description: Claude Drawing (Claude 绘图). Paint an image in Python code, stroke by stroke, with no image-generation model and no API key (numpy + Pillow only). 83 styles in lib\/ (ink wash, watercolor, oil impasto, ukiyo-e, pixel art, clay, papercut, cyberpunk, blueprint, stained glass, comic, and more), each with an example script, plus stage snapshots for a "being painted" GIF. Use when the user asks to draw, paint or illustrate a picture in code or without an image model. Skill text is in Chinese./' \
    ~/.claude/skills/claude-drawing/SKILL.md
  pip install -q --break-system-packages -r ~/.claude/skills/claude-drawing/requirements.txt || echo "claude-drawing: numpy/Pillow install failed"
else
  echo "could not clone cloveric/claude-drawing-skill: skipping"
fi
# vox-explainer (CK42BB/vox-explainer-skill): a Vox-style explainer film from one topic (script, voiceover, keyframes,
# animation, music, subtitles, assembled with ffmpeg). Instructions only, no code. Every generation step is a paid
# Atlas Cloud API call (about $3-8 per 60 s film): needs ATLASCLOUD_API_KEY and api.atlascloud.ai reachable.
if git clone -q --depth 1 https://github.com/CK42BB/vox-explainer-skill.git "$tmp/vox-explainer"; then
  rm -rf ~/.claude/skills/vox-explainer && mkdir -p ~/.claude/skills/vox-explainer
  (cd "$tmp/vox-explainer" && cp -r SKILL.md LICENSE references ~/.claude/skills/vox-explainer/)
else
  echo "could not clone CK42BB/vox-explainer-skill: skipping"
fi
# solidworks-mcp skill (soheil-mp/solidworks-mcp): how to drive SOLIDWORKS through that MCP server.
# The servers themselves are Windows-only: install them there with scripts/install-solidworks-mcp.ps1.
if git clone -q --depth 1 https://github.com/soheil-mp/solidworks-mcp.git "$tmp/solidworks-mcp"; then
  rm -rf ~/.claude/skills/solidworks-mcp
  cp -r "$tmp/solidworks-mcp/skills/solidworks-mcp" ~/.claude/skills/solidworks-mcp
else
  echo "could not clone soheil-mp/solidworks-mcp: skipping"
fi
# Papermorph (DozenTwelve/Papermorph): narrated, animated web books, picture books, documentaries and shorts.
# Only the skill folder (SKILL.md, references, scripts, templates) is installed, not the repo's site/ books.
# Needs uv, ffmpeg and Playwright Chromium + Firefox at use time.
if git clone -q --depth 1 https://github.com/DozenTwelve/Papermorph.git "$tmp/papermorph"; then
  rm -rf ~/.claude/skills/papermorph
  cp -r "$tmp/papermorph/.claude/skills/papermorph" ~/.claude/skills/papermorph
else
  echo "could not clone DozenTwelve/Papermorph: skipping"
fi
# YouTube agent (Jakeschincariol/youtube-agent-skill): eleven yt-* skills (script, package, edit, retention, shorts, ...).
# Plain Python 3, no dependencies, no API key. The skills read the voice profile at ~/.claude/youtube/voice.md;
# this repo's youtube/voice.md is the copy that lasts, so fill that one in.
if git clone -q --depth 1 https://github.com/Jakeschincariol/youtube-agent-skill.git "$tmp/youtube-agent"; then
  for d in "$tmp"/youtube-agent/skills/yt-*; do
    rm -rf ~/.claude/skills/"$(basename "$d")"
    cp -r "$d" ~/.claude/skills/
  done
  mkdir -p ~/.claude/youtube
  if [ -f youtube/voice.md ]; then cp youtube/voice.md ~/.claude/youtube/voice.md
  else cp -n "$tmp/youtube-agent/templates/voice.md" ~/.claude/youtube/voice.md; fi
else
  echo "could not clone Jakeschincariol/youtube-agent-skill: skipping"
fi
# CLI-Anything (HKUDS/CLI-Anything): turns software into agent-native CLIs.
# cli-hub browses and installs ready-made CLIs (catalog at hkuds.github.io, redirecting to clianything.cc); the cli-hub-meta-skill teaches
# the agent to use it; the Claude Code plugin adds /cli-anything to generate a CLI for new software.
pip install -q --break-system-packages cli-anything-hub || echo "cli-anything-hub install failed: skipping"
if git clone -q --depth 1 https://github.com/HKUDS/CLI-Anything.git "$tmp/cli-anything"; then
  rm -rf ~/.claude/skills/cli-hub-meta-skill
  cp -r "$tmp/cli-anything/cli-hub-meta-skill" ~/.claude/skills/cli-hub-meta-skill
else
  echo "could not clone HKUDS/CLI-Anything: skipping"
fi
if command -v claude >/dev/null; then
  { claude plugin marketplace add HKUDS/CLI-Anything && claude plugin install cli-anything; } >/dev/null 2>&1 \
    || echo "cli-anything plugin install failed: run '/plugin marketplace add HKUDS/CLI-Anything' then '/plugin install cli-anything'"
fi
# Game-Anything (HKUDS/Game-Anything, MIT): turns a topic into a playable browser game. It is workspace-based: the npm
# package (the ga CLI and a project MCP server) and its specialist skills go into ~/game-anything; the skills are also
# copied to ~/.claude/skills so any session can use them. Its own "init" stops when the Chromium download is blocked,
# so the package and skills are installed directly and the browser download is attempted last.
if command -v npm >/dev/null; then
  mkdir -p ~/game-anything
  if npm install --prefix ~/game-anything --ignore-scripts --no-audit --no-fund game-anything@latest >/dev/null 2>&1 \
    && (cd ~/game-anything && node node_modules/game-anything/scripts/install-skills.mjs . >/dev/null 2>&1); then
    for d in ~/game-anything/.claude/skills/*/; do
      n=$(basename "$d"); rm -rf ~/.claude/skills/"$n"; cp -r "$d" ~/.claude/skills/"$n"
    done
    (cd ~/game-anything && npx --no-install playwright install chromium >/dev/null 2>&1) \
      || echo "Game-Anything: Chromium download failed; run ga with GA_CHROMIUM_CHANNEL=chrome to use the installed Chrome"
  else
    echo "Game-Anything install failed: skipping"
  fi
fi
# Reel Studio (mohamedabdou-ai/reel-studio, Apache-2.0): turns a recording or an idea into a 9:16 reel with Arabic
# captions and motion. Windows 64-bit only: its own setup refuses to run elsewhere, so it cannot render from a cloud
# session. The repo is kept in ~/reel-studio and its two skills (reel-studio, social-captions) are installed from it.
# The reel-studio skill links its guides relative to the studio folder, so the installed copy points at ~/reel-studio.
if [ -d ~/reel-studio/.git ]; then git -C ~/reel-studio pull -q --ff-only || true
else git clone -q --depth 1 https://github.com/mohamedabdou-ai/reel-studio.git ~/reel-studio || echo "could not clone mohamedabdou-ai/reel-studio: skipping"; fi
if [ -f ~/reel-studio/.claude/skills/reel-studio/SKILL.md ]; then
  rm -rf ~/.claude/skills/reel-studio; mkdir -p ~/.claude/skills/reel-studio
  sed -e "s#\\.\\./\\.\\./\\.\\./#$HOME/reel-studio/#g" \
      -e "s#Run commands from the studio root, three levels above this file\\.#The studio root is $HOME/reel-studio: run commands there. Its setup and render run on Windows 64-bit only; on Linux or macOS use the guides for planning and say that rendering needs a Windows computer.#" \
      ~/reel-studio/.claude/skills/reel-studio/SKILL.md > ~/.claude/skills/reel-studio/SKILL.md
  rm -rf ~/.claude/skills/social-captions
  cp -r ~/reel-studio/.claude/skills/social-captions ~/.claude/skills/social-captions
fi
# noor-tv (majedphotos/noor-tv): cleans an Android TV / Google TV over adb (disables, never uninstalls) and adds a
# home screen with prayer times, adhan and reminders. Needs a laptop on the same Wi-Fi as the TV, so it cannot run
# from a cloud session. The repo is kept in ~/noor-tv because the skill runs its tools/ and launcher-patch/ scripts.
if [ -d ~/noor-tv/.git ]; then git -C ~/noor-tv pull -q --ff-only || true
else git clone -q --depth 1 https://github.com/majedphotos/noor-tv.git ~/noor-tv || echo "could not clone majedphotos/noor-tv: skipping"; fi
if [ -d ~/noor-tv/skills/noor-tv ]; then
  rm -rf ~/.claude/skills/noor-tv
  cp -r ~/noor-tv/skills/noor-tv ~/.claude/skills/noor-tv
fi
# Clipwing skills (Clipwing/skills): its real-sfx (sound design from your own sound library, frame-exact) and
# hyperframes-to-after-effects. This repo already has its own skill named real-sfx, so Clipwing's is installed
# as real-sfx-clipwing. Cloned at install time, not stored here: the upstream repo states no licence.
if git clone -q --depth 1 https://github.com/Clipwing/skills.git "$tmp/clipwing"; then
  rm -rf ~/.claude/skills/real-sfx-clipwing ~/.claude/skills/hyperframes-to-after-effects
  cp -r "$tmp/clipwing/skills/real-sfx" ~/.claude/skills/real-sfx-clipwing
  sed -i '0,/^name: real-sfx$/s//name: real-sfx-clipwing/' ~/.claude/skills/real-sfx-clipwing/SKILL.md
  cp -r "$tmp/clipwing/skills/hyperframes-to-after-effects" ~/.claude/skills/hyperframes-to-after-effects
else
  echo "could not clone Clipwing/skills: skipping"
fi
# Lenis (darkroomengineering/lenis, MIT): smooth scroll for websites; the skill is its authors' setup and debugging guide
# (CSS, the frame loop, GSAP ScrollTrigger sync, React / Next.js / Vue). The skills CLI rejects its header (an unquoted
# ": " in the description), so the skill is copied here and the description quoted.
if git clone -q --depth 1 https://github.com/darkroomengineering/lenis.git "$tmp/lenis"; then
  rm -rf ~/.claude/skills/lenis
  cp -r "$tmp/lenis/skills/lenis" ~/.claude/skills/lenis
  grep -q '^description: [^"].*: ' ~/.claude/skills/lenis/SKILL.md && ! grep -q '^description: .*"' ~/.claude/skills/lenis/SKILL.md \
    && sed -i '0,/^description: \(.*\)$/s//description: "\1"/' ~/.claude/skills/lenis/SKILL.md
else
  echo "could not clone darkroomengineering/lenis: skipping"
fi
# Magic UI (magicuidesign/magicui, MIT): animated React components added through the shadcn registry (@magicui/*).
# The skill is the project's own (skills/magic-ui): component choice, install steps, section recipes.
if git clone -q --depth 1 https://github.com/magicuidesign/magicui.git "$tmp/magicui"; then
  rm -rf ~/.claude/skills/magic-ui
  cp -r "$tmp/magicui/skills/magic-ui" ~/.claude/skills/magic-ui
else
  echo "could not clone magicuidesign/magicui: skipping"
fi
# React Bits (DavidHDev/react-bits, MIT + Commons Clause): 215+ animated React components, copied into a project one
# at a time. This repo's react-bits skill says how; only the list of free components is downloaded here.
curl -fsSL https://raw.githubusercontent.com/DavidHDev/react-bits/main/public/llms.txt 2>/dev/null \
  | sed '/^## React Bits Pro/,$d' > "$tmp/react-bits-catalog.md" || true
if [ -s "$tmp/react-bits-catalog.md" ]; then
  cp "$tmp/react-bits-catalog.md" ~/.claude/skills/react-bits/catalog.md
else
  echo "could not download the React Bits component list: skipping"
fi
rm -rf "$tmp"
# MarkItDown (microsoft/markitdown): PDF, Word, PowerPoint, Excel, images and more to Markdown (`markitdown file.pdf -o file.md`).
# The Windows right-click menu entry is separate: scripts/install-markitdown-context-menu.ps1.
pip install -q --break-system-packages 'markitdown[all]' || echo "markitdown install failed: skipping"
# HandBrakeCLI (HandBrake/HandBrake): shrink or convert a video from the terminal,
# e.g. `HandBrakeCLI -i in.mp4 -o out.mp4 --preset "Fast 1080p30"`. Debian/Ubuntu package; needs root.
if ! command -v HandBrakeCLI >/dev/null && command -v apt-get >/dev/null && [ "$(id -u)" = 0 ]; then
  (apt-get update -qq && apt-get install -y -qq handbrake-cli) >/dev/null 2>&1 || echo "HandBrakeCLI install failed: skipping"
fi
# Cicada (wquguru/cicada): live bilingual subtitles, meeting notes and interpreting for whatever the computer plays.
# A desktop app (Ubuntu 22.04 / 24.04 with GTK 3 and sound), so it is skipped on a server or in a cloud session.
# Windows: scripts/install-cicada.ps1.
scripts/install-cicada.sh || true
if command -v npx >/dev/null; then
  npm install -g --silent skills           # skills CLI (vercel-labs/skills)
  skills add vercel-labs/skills -g -y      # find-skills skill
  skills add hypit-ai/hypit -g -y          # official Hypit skill install
  # AutoAE motion-graphics templates (needs Node 24+ at use time; sign in with `npx @autoae/cli auth login`)
  NODE_USE_ENV_PROXY=1 skills add https://autoae.online -g -y || echo "AutoAE skill install failed: skipping"
  # video-director only, from imMamdouhaboammar/designly (AI video directing and multi-model prompting)
  skills add imMamdouhaboammar/designly --skill video-director -g -y || echo "video-director install failed: skipping"
  npm install -g --silent @hypit/hypit     # Hypit CLI
  # Design, coding, marketing, video and notes skills. Installed as skills only: the plugin forms of
  # impeccable and ponytail also add hooks that run on every session, and those are left out here.
  for r in pbakaus/impeccable DietrichGebert/ponytail coreyhaines31/marketingskills heygen-com/hyperframes \
           remotion-dev/skills kepano/obsidian-skills; do
    skills add "$r" -g -y || echo "$r install failed: skipping"
  done
  # marketingskills and claude-ads both ship a skill named "ads"; the marketing one becomes marketing-ads.
  if [ -d ~/.agents/skills/ads ] && grep -q '^name: ads$' ~/.agents/skills/ads/SKILL.md; then
    rm -rf ~/.agents/skills/marketing-ads ~/.claude/skills/marketing-ads ~/.claude/skills/ads
    mv ~/.agents/skills/ads ~/.agents/skills/marketing-ads
    sed -i '0,/^name: ads$/s//name: marketing-ads/' ~/.agents/skills/marketing-ads/SKILL.md
    ln -s ../../.agents/skills/marketing-ads ~/.claude/skills/marketing-ads
  fi
  # claude-ads (AgriciDaniel/claude-ads): paid-ads audits and plans for 12 platforms, via its own installer
  # (34 skills in ~/.claude/skills, 25 agents in ~/.claude/agents). --no-deps: its hash-locked Python
  # dependencies (PDF reports, screenshots) have no lock for every Python version; install them by hand if needed.
  ads_tmp=$(mktemp -d)
  if git clone -q --depth 1 https://github.com/AgriciDaniel/claude-ads.git "$ads_tmp/claude-ads"; then
    (cd "$ads_tmp/claude-ads" && bash install.sh --source=local --no-deps >/dev/null) || echo "claude-ads install failed: skipping"
  else
    echo "could not clone AgriciDaniel/claude-ads: skipping"
  fi
  rm -rf "$ads_tmp"
  # ruflo (ruvnet/ruflo): multi-agent orchestration. Only its core skill, which runs `npx ruflo` when asked.
  # Not installed: its plugins, MCP server and the hooks that run around every command and file edit.
  skills add ruvnet/ruflo --skill ruflo -g -y || echo "ruflo skill install failed: skipping"
  # OmniRoute (cheaper-inference/OmniRoute): local AI gateway, one endpoint for many model providers (~580 MB).
  # Not a skill: start it with `omniroute`, then set providers up in its dashboard at http://localhost:20128.
  npm install -g --silent omniroute || echo "omniroute install failed: skipping"
  # playwright-cli (microsoft/playwright-cli): browser automation from the terminal, plus its skill.
  npm install -g --silent @playwright/cli || echo "playwright-cli install failed: skipping"
  skills add microsoft/playwright-cli --skill playwright-cli -g -y || echo "playwright-cli skill install failed: skipping"
  # Web design and frontend skills.
  # hallmark (Nutlope/hallmark): new pages that look designed, not generated.
  # transitions.dev (Jakubantalik/transitions.dev): ready CSS transitions; transitions-dev and transitions-polish.
  # stitch-skills (google-labs-code/stitch-skills): 16 skills for Google Stitch, design to code and back.
  #   They need the Stitch MCP server and a Stitch API key at use time; neither is set up here.
  # gsap-skills (greensock/gsap-skills, MIT): GSAP's official 8 skills (core, timeline, ScrollTrigger, plugins,
  #   utils, React, other frameworks, performance). GSAP itself is added per project with `npm install gsap`.
  for r in Nutlope/hallmark Jakubantalik/transitions.dev google-labs-code/stitch-skills greensock/gsap-skills; do
    skills add "$r" -g -y || echo "$r install failed: skipping"
  done
  # ui-ux-pro-max only: the repo's other skills have plain names (design, brand, slides) and are left out.
  skills add nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max -g -y || echo "ui-ux-pro-max install failed: skipping"
  # agent-browser (vercel-labs/agent-browser): browser automation CLI for agents, plus its skill.
  # Run `agent-browser install` once to download its Chrome.
  npm install -g --silent agent-browser || echo "agent-browser install failed: skipping"
  skills add vercel-labs/agent-browser -g -y || echo "agent-browser skill install failed: skipping"
  # Command-line forms of two open-source desktop apps (the apps themselves: scripts/install-desktop-apps.ps1).
  # Bitwarden CLI (bitwarden/clients): `bw` reads and fills a password vault from the terminal (~100 MB).
  #   Needs your own sign-in (`bw login`) and, in a cloud session, the Bitwarden hosts allowed in the network settings.
  # Joplin terminal app (laurent22/joplin): `joplin` keeps Markdown notes and syncs them (~310 MB).
  npm install -g --silent @bitwarden/cli || echo "Bitwarden CLI install failed: skipping"
  npm install -g --silent joplin || echo "Joplin terminal app install failed: skipping"
else
  echo "npx not found: skipping skills CLI and hypit"
fi
# graphify (safishamsi/graphify): maps a codebase into a knowledge graph you can query (/graphify .).
# `graphify install` writes the skill and adds a short graphify section to ~/.claude/CLAUDE.md.
if command -v uv >/dev/null; then
  # MoneyPrinterTurbo (harry0703/MoneyPrinterTurbo): a finished short video from a topic (script, stock footage,
  # voice, subtitles, music). `mpt` is the official PyPI package; the one named MoneyPrinterTurbo is a third party's.
  # ~1.3 GB in its own environment. Run `mpt webui` or `mpt cli --help`; keys go in the config.toml it creates.
  uv tool install -q mpt --python 3.11 || echo "mpt (MoneyPrinterTurbo) install failed: skipping"
  { uv tool install -q graphifyy && PATH="$HOME/.local/bin:$PATH" graphify install >/dev/null; } || echo "graphify install failed: skipping"
else
  echo "uv not found: skipping graphify"
fi
# frontend-slides (zarazhangrui/frontend-slides, MIT): animation-rich HTML presentations from scratch or from a PPTX,
# with style presets to choose from. General decks; this repo's own interactive-report covers map-based reports.
if git clone -q --depth 1 https://github.com/zarazhangrui/frontend-slides.git "$tmp/frontend-slides"; then
  rm -rf ~/.claude/skills/frontend-slides && mkdir -p ~/.claude/skills/frontend-slides
  (cd "$tmp/frontend-slides" && cp -r SKILL.md LICENSE STYLE_PRESETS.md animation-patterns.md html-template.md \
    viewport-base.css bold-template-pack scripts ~/.claude/skills/frontend-slides/)
else
  echo "could not clone zarazhangrui/frontend-slides: skipping"
fi
# Stageshow (benjitaylor/skills, MIT): faux product UI that looks like the real product, as a still or an animated
# cursor demo, in React + CSS, with a kit, gold examples and scripts that film the result. `npm install` (~115 MB)
# is what the example preview (`npm run dev`) and the filming scripts need. Filming uses an installed Chrome;
# in a cloud session set CHROME_PATH=<repo>/scripts/chrome-nosandbox.sh.
if git clone -q --depth 1 https://github.com/benjitaylor/skills.git "$tmp/benjitaylor-skills"; then
  rm -rf ~/.claude/skills/stageshow
  cp -r "$tmp/benjitaylor-skills/stageshow" ~/.claude/skills/stageshow
  if command -v npm >/dev/null; then
    (cd ~/.claude/skills/stageshow && npm install --silent --no-audit --no-fund) || echo "stageshow: npm install failed"
  fi
else
  echo "could not clone benjitaylor/skills: skipping stageshow"
fi
# Spec Kit (github/spec-kit, MIT): the `specify` CLI for spec-driven development, where the AI writes the spec and
# the plan before any code. Its /speckit-* skills are per project: run `specify init . --integration claude` in one.
if command -v uv >/dev/null; then
  uv tool install -q specify-cli || echo "spec-kit (specify-cli) install failed: skipping"
else
  echo "uv not found: skipping spec-kit"
fi
# Blueprint (Nyxera0x/blueprint, MIT): a floor plan, a pen sketch or reference images turned into a 3D house in Blender,
# as code, then a film of it building itself. The repo's docs/ (20 MB of README GIFs) is left out. Rendering needs
# Blender 4.2+ on PATH and in practice an NVIDIA GPU, so it is for your own computer: this script does not install Blender.
if git clone -q --depth 1 https://github.com/Nyxera0x/blueprint.git "$tmp/blueprint"; then
  rm -rf ~/.claude/skills/blueprint && mkdir -p ~/.claude/skills/blueprint
  (cd "$tmp/blueprint" && cp -r SKILL.md LICENSE run_sfx.py houses kit sfx tools ~/.claude/skills/blueprint/)
  pip install -q --break-system-packages pillow numpy opencv-python-headless || echo "blueprint: pip install failed"
else
  echo "could not clone Nyxera0x/blueprint: skipping"
fi
# EffectCraft (storytold/effectcraft): open-source motion graphics app with its own MCP server, plus two skills.
# Linux x86_64 / arm64 into ~/.local, checksum checked. Windows: scripts/install-effectcraft.ps1.
scripts/install-effectcraft.sh || true
# Website Rebuilder (pantheonmarketing/claude-website-rebuilder, MIT): finds local businesses with outdated websites,
# rebuilds them as a 4-page site and makes a BEFORE/AFTER pitch image. The repo is kept in ~/claude-website-rebuilder
# because the skill runs its scripts/ from there. The Python playwright version is pinned to the pre-installed
# browser when there is one (cloud sessions); otherwise `playwright install chromium` downloads its own.
if [ -d ~/claude-website-rebuilder/.git ]; then git -C ~/claude-website-rebuilder pull -q --ff-only || true
else git clone -q --depth 1 https://github.com/pantheonmarketing/claude-website-rebuilder.git ~/claude-website-rebuilder \
  || echo "could not clone pantheonmarketing/claude-website-rebuilder: skipping"; fi
if [ -d ~/claude-website-rebuilder/skills/website-rebuilder ]; then
  rm -rf ~/.claude/skills/website-rebuilder
  cp -r ~/claude-website-rebuilder/skills/website-rebuilder ~/.claude/skills/website-rebuilder
  sed -i 's|^Run Claude Code from the repo folder so it can use `scripts/`\.|The scripts are in `~/claude-website-rebuilder/scripts/`: run them from that folder, or by full path.|' \
    ~/.claude/skills/website-rebuilder/SKILL.md
  pwv=$(node -e "console.log(require('playwright/package.json').version)" 2>/dev/null || true)
  if [ -n "$pwv" ] && [ -d "${PLAYWRIGHT_BROWSERS_PATH:-/nonexistent}" ]; then
    pip install -q --break-system-packages "playwright==$pwv" pillow || echo "website-rebuilder: pip install failed"
  else
    { pip install -q --break-system-packages playwright pillow && python3 -m playwright install chromium; } \
      || echo "website-rebuilder: playwright/pillow install failed"
  fi
fi
# SkillSpector (NVIDIA/SkillSpector): security scanner for agent skills. `skillspector scan <dir|repo-url|zip> --no-llm`
# gives a 0-100 risk score before a skill is installed; it reads the skill, never runs it. Python 3.13 is pinned
# because yara-python has no wheels for newer interpreters. The MCP server lets Claude call the scan as a tool.
if command -v uv >/dev/null; then
  if uv tool install -q --python 3.13 'skillspector[mcp] @ git+https://github.com/NVIDIA/skillspector.git'; then
    if command -v claude >/dev/null && ! claude mcp get skillspector >/dev/null 2>&1; then
      claude mcp add skillspector --scope user -- "$HOME/.local/bin/skillspector" mcp \
        || echo "skillspector MCP registration failed: skipping"
    fi
  else
    echo "skillspector install failed: skipping"
  fi
else
  echo "uv not found: skipping skillspector"
fi
# Developer tools from the reel "five projects every AI engineer should know" (uv is installed at the top).
if command -v npm >/dev/null; then
  # Supabase CLI (supabase/cli): `supabase init`, `supabase start` (local Postgres, auth, storage: needs Docker running),
  # `supabase login` + `supabase link` for a hosted project.
  npm install -g --silent supabase || echo "Supabase CLI install failed: skipping"
  # Reference MCP servers, Node half (modelcontextprotocol/servers): mcp-server-filesystem <dir>..., mcp-server-memory,
  # mcp-server-sequential-thinking. Teaching examples, not production code; registered with Claude Code further down.
  npm install -g --silent @modelcontextprotocol/server-filesystem @modelcontextprotocol/server-memory \
    @modelcontextprotocol/server-sequential-thinking || echo "reference MCP servers (npm) install failed: skipping"
else
  echo "npm not found: skipping Supabase CLI and the Node reference MCP servers"
fi
if command -v uv >/dev/null; then
  # LiteLLM proxy (BerriAI/litellm, ~800 MB): one OpenAI-format endpoint for 100+ model providers, with cost tracking.
  # It refuses to start without a master key: LITELLM_MASTER_KEY="sk-$(openssl rand -hex 32)" litellm --config config.yaml
  uv tool install -q 'litellm[proxy]' || echo "LiteLLM install failed: skipping"
  # Open WebUI (open-webui/open-webui): a self-hosted ChatGPT-like page for Ollama or any OpenAI-format API
  # (`open-webui serve`, then http://localhost:8080). CPU-only PyTorch when download.pytorch.org is reachable,
  # otherwise the PyPI default with the CUDA libraries (~6.8 GB).
  uv tool install -q --python 3.11 open-webui --index https://download.pytorch.org/whl/cpu --index-strategy unsafe-best-match \
    || uv tool install -q --python 3.11 open-webui || echo "Open WebUI install failed: skipping"
  # Reference MCP servers, Python half: mcp-server-git, mcp-server-fetch, mcp-server-time.
  for s in mcp-server-git mcp-server-fetch mcp-server-time; do
    uv tool install -q "$s" || echo "$s install failed: skipping"
  done
else
  echo "uv not found: skipping LiteLLM, Open WebUI and the Python reference MCP servers"
fi
# Register five of the reference MCP servers with Claude Code at user scope (asked for on 2026-12-04). mcp-server-memory
# stays unregistered: Claude Code's own memory uses the name "memory". The filesystem server may read and write only
# under MCP_FILESYSTEM_DIR (default: your home folder).
if command -v claude >/dev/null; then
  mcp_reg() { # name, command, args...
    local name=$1 bin; shift
    bin=$(PATH="$HOME/.local/bin:$PATH" command -v "$1") || { echo "$1 not installed: $name MCP not registered"; return 0; }
    shift
    claude mcp get "$name" >/dev/null 2>&1 || claude mcp add "$name" --scope user -- "$bin" "$@" \
      || echo "$name MCP registration failed: skipping"
  }
  mcp_reg fetch mcp-server-fetch
  mcp_reg git mcp-server-git
  mcp_reg time mcp-server-time
  mcp_reg filesystem mcp-server-filesystem "${MCP_FILESYSTEM_DIR:-$HOME}"
  mcp_reg sequential-thinking mcp-server-sequential-thinking
fi
# Perplexity MCP server (perplexityai/modelcontextprotocol): web search inside Claude. Needs a paid API key,
# so it is registered only when PERPLEXITY_API_KEY is set in the environment.
if [ -n "${PERPLEXITY_API_KEY:-}" ] && command -v claude >/dev/null && ! claude mcp get perplexity >/dev/null 2>&1; then
  claude mcp add perplexity --scope user -e PERPLEXITY_API_KEY="$PERPLEXITY_API_KEY" \
    -- npx -y @perplexity-ai/mcp-server || echo "perplexity MCP registration failed: skipping"
fi
# Phone Harness MCP (phone-harness/mcp): lets Claude drive a cloud Android emulator or iPhone. Only registered here:
# nothing works, and nothing is charged, until you sign in with a Phone Harness account (/mcp in Claude Code).
if command -v claude >/dev/null && ! claude mcp get phone-harness >/dev/null 2>&1; then
  claude mcp add --transport http phone-harness https://mcp.phone-harness.com/mcp --scope user \
    || echo "phone-harness MCP registration failed: skipping"
fi
# Ootto MCP (ootto.ai): plans and makes social reels from a website, in your voice and brand colours. Only registered here:
# nothing works until you sign in with an Ootto account (/mcp in Claude Code). Ootto is a paid service.
if command -v claude >/dev/null && ! claude mcp get ootto >/dev/null 2>&1; then
  claude mcp add --transport http ootto https://mcp.ootto.ai/mcp --scope user \
    || echo "ootto MCP registration failed: skipping"
fi
# Video ShotCraft (Vincentwei1021/video-shotcraft, Apache-2.0): cinematic product videos from a frontend project or a
# webpage, with Remotion, real page captures, shot cards, beat sync and sound design. Skill text is in Chinese.
# The whole repo is the skill (template/, assets/, demos/, references/); `npm install` runs per video project.
if git clone -q --depth 1 https://github.com/Vincentwei1021/video-shotcraft.git "$tmp/video-shotcraft"; then
  rm -rf ~/.claude/skills/video-shotcraft "$tmp/video-shotcraft/.git"
  cp -r "$tmp/video-shotcraft" ~/.claude/skills/video-shotcraft
else
  echo "could not clone Vincentwei1021/video-shotcraft: skipping"
fi
# pixelfx (patch-gg/pixelfx, MIT): 244 pixel art effects written as code, and a skill that finds, recolors, exports
# and makes them. The skill works inside a checkout of the library, kept in ~/pixelfx. Node 18+ only, no npm install.
if [ -d ~/pixelfx/.git ]; then git -C ~/pixelfx pull -q --ff-only || true
else git clone -q --depth 1 https://github.com/patch-gg/pixelfx.git ~/pixelfx || echo "could not clone patch-gg/pixelfx: skipping"; fi
if [ -d ~/pixelfx/skills/pixelfx ]; then
  rm -rf ~/.claude/skills/pixelfx
  cp -r ~/pixelfx/skills/pixelfx ~/.claude/skills/pixelfx
  sed -i 's|^1\. Work in a pixelfx checkout\. |1. Work in a pixelfx checkout: `install.sh` keeps one in `~/pixelfx`. |' ~/.claude/skills/pixelfx/SKILL.md
fi
# Lemo-Opuscar (lemomo-ai/lemo-opuscar): 99 film styles made entirely in code. The skill's setup.sh keeps the style
# library in ~/lemo-opuscar (a sparse clone). Its render packages are not installed here: the skill runs
# `setup.sh deps` (a few minutes) before the first film.
if git clone -q --depth 1 --filter=blob:none --sparse https://github.com/lemomo-ai/lemo-opuscar.git "$tmp/lemo-opuscar" \
  && git -C "$tmp/lemo-opuscar" sparse-checkout set plugin/skills/lemo-opuscar 2>/dev/null; then
  rm -rf ~/.claude/skills/lemo-opuscar
  cp -r "$tmp/lemo-opuscar/plugin/skills/lemo-opuscar" ~/.claude/skills/lemo-opuscar
  (cd "$HOME" && sh ~/.claude/skills/lemo-opuscar/scripts/setup.sh >/dev/null) || echo "lemo-opuscar: library download failed"
else
  echo "could not clone lemomo-ai/lemo-opuscar: skipping"
fi
# librosa (ISC): beat, tempo and onset analysis in Python, for cutting video on the music.
pip install -q --break-system-packages librosa || echo "librosa install failed: skipping"
# Manim Community (MIT): math and explainer animation in Python, the `manim` command. Installed as a uv tool, in its
# own environment. LaTeX formulas (MathTex) need a TeX install, which this script does not add; Text() works without.
if command -v uv >/dev/null; then
  uv tool install -q manim || echo "manim install failed: skipping"
else
  echo "uv not found: skipping manim"
fi
# MCP for Blender (ahujasid/mcp-for-blender, formerly blender-mcp; a community project): Claude drives a running
# Blender. It needs Blender open on the same machine with the add-on on, so it is registered only where Blender is
# installed: after this, run `uvx mcp-for-blender install-addon` once and enable the add-on in Blender.
if command -v blender >/dev/null && command -v uvx >/dev/null && command -v claude >/dev/null \
  && ! claude mcp get blender >/dev/null 2>&1; then
  claude mcp add blender --scope user -- uvx mcp-for-blender || echo "blender MCP registration failed: skipping"
fi
# pskoett-ai-skills (pskoett/pskoett-ai-skills, MIT): 18 workflow skills for coding agents (task framing, drift and
# context checks, self-healing, verify-gate, simplify-and-harden, learnings and evals), plus its two self-improvement
# hooks in ~/.claude/settings.json: a reminder on prompts that read as a correction or a failure, and one after a
# failed Bash command.
if git clone -q --depth 1 https://github.com/pskoett/pskoett-ai-skills.git "$tmp/pskoett-ai-skills"; then
  for d in "$tmp/pskoett-ai-skills"/plugin/skills/*/; do
    n=$(basename "$d")
    rm -rf ~/.claude/skills/"$n" && cp -r "$d" ~/.claude/skills/"$n"
  done
  python3 - <<'PY' || echo "pskoett-ai-skills: hooks not registered"
import json, os
p = os.path.expanduser("~/.claude/settings.json")
d = os.path.expanduser("~/.claude/skills/self-improvement/scripts")
try:
    s = json.load(open(p))
except FileNotFoundError:
    s = {}
hooks = s.setdefault("hooks", {})
for event, matcher, cmd in (
    ("UserPromptSubmit", None, f'"{d}/activator.sh"'),
    ("PostToolUseFailure", "Bash", f'"{d}/error-detector.sh" claude-code'),
):
    groups = hooks.setdefault(event, [])
    if any(h.get("command") == cmd for g in groups for h in g.get("hooks", [])):
        continue
    g = {"hooks": [{"type": "command", "command": cmd}]}
    if matcher:
        g["matcher"] = matcher
    groups.append(g)
json.dump(s, open(p, "w"), indent=2)
PY
else
  echo "could not clone pskoett/pskoett-ai-skills: skipping"
fi
# motion-skills (iart-ai/motion-skills, MIT): 10 motion graphics skills (explainer video, chart animation, animated
# infographic, talking-head b-roll, lower thirds, Remotion video, canvas animation, repo launch video, art direction,
# animation principles).
if git clone -q --depth 1 https://github.com/iart-ai/motion-skills.git "$tmp/motion-skills"; then
  for d in "$tmp/motion-skills"/skills/*/; do
    n=$(basename "$d")
    rm -rf ~/.claude/skills/"$n" && cp -r "$d" ~/.claude/skills/"$n"
  done
else
  echo "could not clone iart-ai/motion-skills: skipping"
fi
# motion-graphics-skills (charlie947/motion-graphics-skills, MIT): 14 launch-grade motion graphics skills (animated
# chart, Apple-style launch film, brand intake, launch video, looping cover GIF, milestone reveal, model showdown,
# motion brief/prompt writer, motion effects, newsletter promo, reel export, reference-to-motion, 3D title sequence).
# vox-explainer is skipped so the existing CK42BB/vox-explainer-skill install above is not overwritten.
if git clone -q --depth 1 https://github.com/charlie947/motion-graphics-skills.git "$tmp/motion-graphics-skills"; then
  for d in "$tmp/motion-graphics-skills"/skills/*/; do
    n=$(basename "$d")
    [ "$n" = vox-explainer ] && continue
    rm -rf ~/.claude/skills/"$n" && cp -r "$d" ~/.claude/skills/"$n"
  done
else
  echo "could not clone charlie947/motion-graphics-skills: skipping"
fi
# claude-video-vision (jordanrendric/claude-video-vision, MIT): Claude watches a video file or YouTube URL, frames via
# ffmpeg and audio via Gemini, local Whisper or OpenAI. The skill, its two commands and its agent are copied, and its
# MCP server (the npm package, run with npx) is registered. Audio through Gemini needs GEMINI_API_KEY.
if git clone -q --depth 1 https://github.com/jordanrendric/claude-video-vision.git "$tmp/claude-video-vision"; then
  rm -rf ~/.claude/skills/video-perception
  cp -r "$tmp/claude-video-vision/skills/video-perception" ~/.claude/skills/video-perception
  mkdir -p ~/.claude/commands ~/.claude/agents
  cp "$tmp/claude-video-vision"/commands/*.md ~/.claude/commands/
  cp "$tmp/claude-video-vision"/agents/*.md ~/.claude/agents/
  if command -v claude >/dev/null && command -v npx >/dev/null && ! claude mcp get claude-video-vision >/dev/null 2>&1; then
    claude mcp add claude-video-vision --scope user -- npx -y claude-video-vision@latest \
      || echo "claude-video-vision MCP registration failed"
  fi
else
  echo "could not clone jordanrendric/claude-video-vision: skipping"
fi
echo "installed: $(ls skills | tr '\n' ' ')"
