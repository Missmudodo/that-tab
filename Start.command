#!/bin/bash
set -eu
cd "$(dirname "$0")"
export PATH="/Applications/Ollama.app/Contents/Resources:/usr/local/bin:/opt/homebrew/bin:$PATH"
if ! command -v ollama >/dev/null; then
  echo 'Install Ollama from https://ollama.com/download/mac and run this file again.'
  exit 1
fi
export OLLAMA_HOST=127.0.0.1:11434
if ! ollama list >/dev/null 2>&1; then
  ollama serve &
  pid=$!
  trap 'kill "$pid" 2>/dev/null || true' EXIT
  for i in {1..30}; do
    if ollama list >/dev/null 2>&1; then break; fi
    sleep 1
  done
fi
ollama show qwen3:4b >/dev/null 2>&1 || ollama pull qwen3:4b
if [ ! -f .venv/ready ] || [ requirements.txt -nt .venv/ready ] || [ ! -s models/whisper/model.bin ] || [ ! -s models/en_US-lessac-medium.onnx ]; then
  if [ ! -x .bootstrap/bin/uv ]; then
    python3 -m pip install --target .bootstrap uv
  fi
  .bootstrap/bin/uv venv --allow-existing --python 3.12 .venv
  .bootstrap/bin/uv pip install --python .venv/bin/python -r requirements.txt
  mkdir -p models
  (cd models && ../.venv/bin/python -m piper.download_voices en_US-lessac-medium)
  .venv/bin/python -c "from huggingface_hub import snapshot_download; snapshot_download('Systran/faster-whisper-base.en',local_dir='models/whisper',allow_patterns=['*.json','model.bin','vocabulary.*'])"
  .venv/bin/python -c "from server import recognizer, speak; recognizer(); assert speak('Ready.')[:4] == b'RIFF'"
  touch .venv/ready
fi
.venv/bin/python server.py --open
