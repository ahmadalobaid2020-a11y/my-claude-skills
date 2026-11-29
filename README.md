# my-claude-skills

Personal Claude Code skills.

| Skill | What it does |
| --- | --- |
| `subtitles` | Subtitles for any video/audio (SRT/VTT), English translation, burn-in. Local faster-whisper + ffmpeg. |
| `video-shorts` | Cut vertical 9:16 shorts from a long video, blur or crop framing, burned captions and title. |
| `thumbnail` | YouTube thumbnails (1280x720) from HTML + Chromium, Arabic fonts, small-size preview check. |
| `real-sfx` | Real recorded sound effects (own files or CC0 from Freesound) placed at timestamps and mixed under the voice. |
| `openverse` | Openly licensed sounds and images from Openverse (CC0/CC), licence and credits kept per file. No API key. |
| `audio-cleanup` | Denoise, de-ess, compress and normalise voice audio (YouTube -14 LUFS by default). |
| `youtube-seo` | Titles, description, tags and real-timestamp chapters from a transcript. |
| `social-post` | X/Instagram/TikTok/LinkedIn posts and threads from a video or text. |
| `yt-dlp` | Download video, audio, subtitles and info with yt-dlp. |
| `hypit` | Clone/produce videos with AI agents via SVML. Installed from [hypit-ai/hypit](https://github.com/hypit-ai/hypit) the official way (`npx skills add hypit-ai/hypit -g`), not stored here. |

| `autoae` | Find and customise animated video templates (intros, outros, titles, lower thirds, logo reveals) with [AutoAE](https://autoae.online). Installed by `install.sh` with `npx skills add https://autoae.online`. Needs Node 24+ and an AutoAE sign-in (`npx @autoae/cli auth login`). |
| `video-director` | Dramaturgy-first AI video directing: 14-field shot cards, pacing, and prompts for Seedance, Kling, Veo and MiniMax. Installed by `install.sh` from [imMamdouhaboammar/designly](https://github.com/imMamdouhaboammar/designly) (this skill only). |
| `video-director-sally` | Direct and build a short motion-graphics video end to end: design options, a reviewable storyboard, motion spec, HyperFrames build and sound. Installed by `install.sh` from [SallyRS/video-director](https://github.com/SallyRS/video-director), renamed so it can sit beside designly's `video-director`. Needs Python 3, ffmpeg and `npx hyperframes`. |
| `earshot` | Lets the agent listen: pick and trim sound effects, check a soundtrack's sync and loudness, tell real recordings from synthesized ones. Installed by `install.sh` from [Leonxlnx/earshot](https://github.com/Leonxlnx/earshot) with `uv` (CPU-only PyTorch), downloads ~1.1 GB of models and registers the `earshot` MCP server. |
| `voicestudio` | Local text-to-speech, voice cloning and design, dubbing and transcription with [VoiceStudio](https://github.com/debpalash/VoiceStudio). `install.sh` builds its headless CPU backend in `~/VoiceStudio` (~2.3 GB), installs the skill and registers the `voicestudio` MCP server. Start the backend each session with `scripts/voicestudio-start.sh`; voice models (e.g. OmniVoice, 2.4 GB) download only when you approve. |
| `bang-motion` | Cinematic motion graphics in the browser (openers, promos, kinetic typography, explainers) as one `index.html` with HTML + CSS + GSAP, optional MP4 export. Installed by `install.sh` from [bangtutorial/bang-motion](https://github.com/bangtutorial/bang-motion) with puppeteer for frame checks. In a cloud container run its scripts with `PUPPETEER_EXECUTABLE_PATH=<repo>/scripts/chrome-nosandbox.sh`; pages load GSAP and fonts from `cdn.jsdelivr.net`, `cdnjs.cloudflare.com` and Google Fonts, so those hosts must be reachable. |
| `handdraw-skill` | Hand-drawn / whiteboard explainer MP4s from a JSON animation DSL (SVG line art, text reveals), rendered with Remotion, optional free Edge TTS narration. Installed and built by `install.sh` from [ToBeWin/HandDraw-Skill](https://github.com/ToBeWin/HandDraw-Skill) (~310 MB with `node_modules`). Needs Node 20+ and ffmpeg. Remotion fetches its browser from `remotion.media` on first render (`install.sh` links the Playwright headless shell instead when one exists); narration needs `speech.platform.bing.com` and, behind the cloud proxy, `wss_proxy="$HTTPS_PROXY"` in front of the render command. Slower narration (a negative `rate` such as `-5%`) fails in the upstream CLI; use `+0%` or faster. |
| `huashu-art-motion` | Art-style animation drawn in code: 36 painting styles (cave art to pixel), explainer animation grammars, narrated-film pipeline, QA gates. Skill text is in Chinese. Installed by `install.sh` from [alchaincyf/huashu-art-motion](https://github.com/alchaincyf/huashu-art-motion) (~74 MB). Needs `uv`, ffmpeg and Playwright Chromium; render with `uv run --with playwright python scripts/engine/render.py ...`. In a cloud container pin Playwright to the pre-installed browser: `--with playwright==$(node -e "console.log(require('playwright/package.json').version)")`. |
| `solidworks-mcp` | Drive a running SOLIDWORKS from Claude: sketch and model parts, assemblies, drawings, import/export, simulation. Two MCP servers, **Windows only** (SOLIDWORKS is), installed there with `powershell -ExecutionPolicy Bypass -File scripts\install-solidworks-mcp.ps1`: `solidworks` from [soheil-mp/solidworks-mcp](https://github.com/soheil-mp/solidworks-mcp) (C#, 161 tools, needs the .NET 10 SDK, built from source) and `solidworks-py` from [HarrierPigeon/Solidworks-MCP-Server](https://github.com/HarrierPigeon/Solidworks-MCP-Server) (Python via `uv`, tools prefixed `solidworks_`). Both are registered with Claude Code at user scope (`-Desktop` adds Claude Desktop, `-Only DotNet` or `-Only Python` installs one). They share one SOLIDWORKS, so use one at a time, and save your work first. `install.sh` installs only the `solidworks-mcp` skill (how to use the first server's tools). |
| `papermorph` | Narrated, animated web books: lessons from textbook PDFs, paper-puppet picture books, documentaries, upright shorts, scroll stories and explorable maps, as static pages. Installed by `install.sh` from [DozenTwelve/Papermorph](https://github.com/DozenTwelve/Papermorph) (skill folder only, MIT). Needs `uv`, ffmpeg and Playwright Chromium + Firefox (`uv run --with playwright playwright install chromium firefox`); narration uses Edge TTS (online) or Kokoro; ElevenLabs/OpenRouter steps are optional and paid. |
| YouTube agent (`yt-*`) | Eleven skills that run a YouTube channel: `yt-script` (hooks off 21 formulas, scored), `yt-package` (title + thumbnail linted as a pair), `yt-edit` (edit decision list from a transcript), `yt-retention`, `yt-shorts`, `yt-chapters`, `yt-seo`, `yt-comment`, `yt-plan`, `yt-viral`, `yt-audit`. Installed by `install.sh` from [Jakeschincariol/youtube-agent-skill](https://github.com/Jakeschincariol/youtube-agent-skill) (MIT). Plain Python 3, no dependencies, no API key; nothing is published for you. Fill in `youtube/voice.md` (your voice profile); `install.sh` copies it to `~/.claude/youtube/voice.md`, which every skill reads. |
| `cli-anything` | Makes software usable by agents through a command line. `cli-hub` (`pip install cli-anything-hub`) browses and installs ready-made CLIs for GIMP, Blender, LibreOffice, Kdenlive, Audacity, OBS and many more (`cli-hub search <word>`, `cli-hub install <name>`); the wrapped application itself must be installed too. The `cli-hub-meta-skill` skill lets Claude find the right CLI for a task, and the Claude Code plugin adds `/cli-anything <path-or-repo>` to generate a CLI for software that has none. Installed by `install.sh` from [HKUDS/CLI-Anything](https://github.com/HKUDS/CLI-Anything) (Apache-2.0). The catalog is read from `hkuds.github.io`, which redirects to `clianything.cc`, so both hosts must be reachable; `cli-hub` sends usage analytics unless `CLI_HUB_NO_ANALYTICS=1` is set. |
| `noor-tv` | Cleans an Android TV or Google TV of the maker's ad and tracking apps (disables them, never uninstalls; a backup with a restore script is made first) and installs a home screen with prayer times, adhan, Hijri date, weather, Quran/adhkar cards and a phone page for sending text or drawings to the screen. Installed by `install.sh` from [majedphotos/noor-tv](https://github.com/majedphotos/noor-tv) (MIT, built on CleanYourTV); the repo is cloned to `~/noor-tv` because the skill runs its scripts from there. Works over `adb` on the local network, so run it from Claude Code on a laptop on the same Wi-Fi as the TV, not from a cloud session. Not for Samsung or LG TVs. Needs adb, JDK 17, the Android SDK, Python 3, yt-dlp and ffmpeg. The phone page has no password: anyone on the home network can open it. |
| noor-tv without a computer | Ready-built APKs of the noor-tv apps for a TV set up without `adb` (adhan banner and sound for Dammam, reminder line, phone page, five video shortcuts; no ad removal and no new home screen). Install page: `docs/tv/` (<https://ahmadalobaid2020-a11y.github.io/my-claude-skills/tv/>, short link <https://tinyurl.com/noor-tv-app>). Changes to the upstream app, credits and rebuild steps: `tv/noor-tv-noadb/`. Not tested on a real TV. |
| `tv/tv-reminders` | "تذكيراتي": an Android TV app that shows reminders over whatever is on screen; reminders are added from a phone page the TV serves on the home network (port 8090, no password). Once, daily or chosen weekdays, optional beep, "show now". Source and build steps in `tv/tv-reminders/`, ready-built APK at `docs/tv/reminders.apk` on the same install page as noor-tv. Logic and phone page tested off-device; not run on a TV. |
| `impeccable` | Frontend design fluency: polish, audit, critique, bolder/quieter and more as `/impeccable <command>`. Installed by `install.sh` from [pbakaus/impeccable](https://github.com/pbakaus/impeccable) as a skill only (the plugin's edit hooks are not installed). |
| `ponytail` (+ `ponytail-audit`, `-review`, `-debt`, `-gain`, `-help`) | "Lazy senior dev" mode: the smallest change that solves the task, plus repo audit and change review. Installed by `install.sh` from [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) as skills only, so it runs when asked for, not on every session. |
| marketingskills | 53 marketing skills (CRO, copywriting, SEO, cold email, pricing, launch, analytics, ...) from [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills). Its `ads` skill is installed as `marketing-ads` so it does not collide with claude-ads. |
| claude-ads (`ads`, `ads-*`) | Paid-ads audits, plans and creative for 12 platforms (`/ads audit`, `/ads google`, ...): 34 skills and 25 agents from [AgriciDaniel/claude-ads](https://github.com/AgriciDaniel/claude-ads), installed with its own installer and `--no-deps` (PDF reports and screenshots need its Python dependencies installed by hand). |
| `playwright-cli` | Browser automation from the terminal ([microsoft/playwright-cli](https://github.com/microsoft/playwright-cli)); `install.sh` installs `@playwright/cli` and the skill. |
| HyperFrames skills | `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `reverse-any-video`, `style-sampling`, `figma`, `remotion-to-hyperframes`, `slideshow` from [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes): write HTML, render video. |
| Remotion skills | 14 `remotion-*` skills from [remotion-dev/skills](https://github.com/remotion-dev/skills) for making video in code. Remotion needs a paid licence for companies above its free threshold (`remotion-license`). |
| `graphify` | Turns a codebase into a knowledge graph to query (`/graphify .`). `install.sh` runs `uv tool install graphifyy` and `graphify install`, which also adds a graphify section to `~/.claude/CLAUDE.md`. |
| Obsidian skills | `obsidian-markdown`, `obsidian-bases`, `obsidian-cli`, `obsidian-headless`, `json-canvas`, `defuddle`, `knap` from [kepano/obsidian-skills](https://github.com/kepano/obsidian-skills). The CLI skills need Obsidian on your own machine. |
| `ruflo` | Multi-agent orchestration (swarms, shared memory, workflows) from [ruvnet/ruflo](https://github.com/ruvnet/ruflo). Only the core skill is installed, so it runs `npx ruflo` when asked; its plugins, MCP server and always-on hooks are not installed. Running `npx ruflo init` inside a project adds those hooks to that project. |
| Perplexity MCP | Web search through [Perplexity](https://github.com/perplexityai/modelcontextprotocol). `install.sh` registers it only when `PERPLEXITY_API_KEY` is set (paid API key). |
| Anthropic skills | `docx`, `pdf`, `pptx`, `xlsx`, `skill-creator`, `frontend-design`, `canvas-design`, `mcp-builder`, `webapp-testing` and the rest of [anthropics/skills](https://github.com/anthropics/skills). Cloned and copied by `install.sh`, not stored here. |

## Video editing skills (from a shared Drive folder)

18 skills copied into `skills/` from the public Google Drive folder "Claude editing skills" (owner hidden, files dated Oct 11). Installed by `install.sh` like the other local skills. Most need ffmpeg and Python 3; several need your own API keys (ElevenLabs, Gemini, Groq, fal) or the Higgsfield MCP, as each `SKILL.md` explains. The `majed-*` folders register under their own names without the prefix (`montage-video`, `motion-video`, `podcast-video`, `davinci-video`, `thumbnail-video`).

| Skill | What it does |
| --- | --- |
| `we-viral-editing` | The We Viral agency editing playbook, with its community reel engine. |
| `famous-reel-editor` | Talking head to a styled 9:16 reel with motion graphics and AI B-roll. |
| `albert-reel` | Green-glass motion-graphics reel, accent colour themeable. |
| `albert-reel-white` | White "popout" reel where the speaker's head breaks out of the frame. |
| `albert-reel-white-screen` | Split-screen tutorial reel (camera + screen recording). |
| `video-ad-editor` | Shared engine for the `majed-*` skills, which look for it under this exact folder name. Talking head to reel or ad: silence cuts, word-timed Arabic captions. Its `00_setup.sh --update` replaces the skill with the latest GitHub release, and `--extras` downloads a DeepFilterNet binary; both only when run. |
| `majed-montage-video` | No-speech clips cut to the beat of a song. |
| `majed-motion-video` | 3D motion-graphics film from text only. |
| `majed-podcast-video` | Multi-camera podcasts and interviews cut into reels. |
| `majed-davinci-video` | Edits inside DaVinci Resolve Studio (needs Resolve on your own machine). |
| `majed-thumbnail-video` | Reel cover / first-frame design. |
| `famous-youtube-editor` | Long-form 16:9 edit with full-screen animations, picture-in-picture and B-roll. |
| `youtube-clean` | Calm long-form edit with Apple-style UI recreations. |
| `youtube-popup-graphic` | Premiere-style UI popup graphics. |
| `youtube-broll-maker` | AI B-roll of yourself from one photo (Higgsfield MCP). |
| `youtube-clipper` | Short clips from a YouTube video (Higgsfield clipper). |
| `capcut-smartcut` | Removes silences and repeated takes from CapCut projects (needs CapCut on your own machine). |
| `open-edit` | Runs edits through VEED's engine. |

Four of them ship the same 11.6 MB `assets/bg-music.m4a` with no licence stated; check its rights before publishing a video that uses it.

Install: `./install.sh` (copies skills to `~/.claude/skills`, adds the Anthropic skills, installs faster-whisper and yt-dlp).
Needs ffmpeg; `thumbnail` needs Node + Playwright Chromium;
`real-sfx` search/download needs a free `FREESOUND_API_KEY`;
`hypit` needs Node 22.15+ (`install.sh` runs the official skill install plus `npm install -g @hypit/hypit`) and a model service such as HypiHub for generation.

## Reference

- [`docs/free-llm-apis.md`](docs/free-llm-apis.md): Arabic summary of LLM APIs with a permanent free tier (limits, conditions, base URLs), from [mnfst/awesome-free-llm-apis](https://github.com/mnfst/awesome-free-llm-apis). Snapshot of 2026-11-29; limits change often.
