#!/usr/bin/env bash
# Start the headless Mimvox server (tarpetos/mimvox) on 127.0.0.1:8765 (CPU) and wait until /health answers.
# The package (mimvox-server, mimvox-mcp) comes from install.sh. The speech runtime and models (~7.6 GB: engine,
# OmniVoice, Whisper) are set up here on the first start of a container; setup resumes if it was interrupted.
# Needs these hosts allowed: huggingface.co, download.pytorch.org, openaipublic.azureedge.net, dl.fbaipublicfiles.com.
set -e
data="${MIMVOX_DATA:-$HOME/.local/share/mimvox}"
log="${MIMVOX_LOG:-$HOME/.mimvox-server.log}"
components="${MIMVOX_COMPONENTS:-speech,omnivoice}"
health() { curl -s --noproxy 127.0.0.1 -o /dev/null -w '%{http_code}' http://127.0.0.1:8765/health; }

if [ "$(health)" = 200 ]; then echo "Mimvox server already running on http://127.0.0.1:8765"; exit 0; fi
command -v mimvox-server >/dev/null || { echo "mimvox-server not found: run install.sh first" >&2; exit 1; }

if [ ! -f "$data/runtime.toml" ]; then
  echo "Setting up the Mimvox runtime in $data (about 7.6 GB, several minutes)..."
  mkdir -p "$data"
  # NLTK refuses to download through a proxy unless told the proxy is trusted; here it is the session's own.
  NLTK_ALLOW_PROXIED_URLOPEN=1 UV_HTTP_TIMEOUT=300 uv run --no-project --python 3.12 python \
    /usr/lib/mimvox/tools/setup/setup.py --yes --skip-toolchain --cpu --data-dir "$data" --components "$components"
fi

nohup mimvox-server --data-dir "$data" >"$log" 2>&1 &
for _ in $(seq 1 60); do
  [ "$(health)" = 200 ] && { echo "Mimvox server running on http://127.0.0.1:8765 (log: $log)"; exit 0; }
  sleep 3
done
echo "Mimvox server did not answer /health within 3 minutes; see $log" >&2
exit 1
