# That Tab

Find a tab by the one weird thing you remember about it. Six fictional pages, two noisy keyboards and a local voice assistant.

**Try it now** — Open `index.html` for keyword search and keyboard sounds. Ask “What was the site that made a sound when I typed?” → “The musical one.” → “Yeah. Why did I save it again?” Type into Key Garden, edit its note and ask again.

**Voice on Mac** — Install [Ollama](https://ollama.com/download/mac) and Python 3 with pip. From the checkout run `bash Start.command`. The first run installs uv locally, prepares Python 3.12 and downloads several GB. Keep Terminal open. Allow the microphone at [127.0.0.1:8765](http://127.0.0.1:8765). Press Control-C to quit.

**Downloads** — [Qwen3 4B](https://ollama.com/library/qwen3:4b) · [Whisper base.en](https://huggingface.co/Systran/faster-whisper-base.en) · [Piper Lessac voice and model card](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/lessac/medium).

**Privacy** — No history access. Notes stay in this browser for this origin. Reset restores the fixture. Audio stays in memory during transcription. No cloud speech fallback. After setup, disconnect and restart to test offline.

**Verification** — Run `python3 -m unittest` and `node test.js` (Node 20+). These use test doubles. The live voice run and recording are pending. Test a two-second pause, Done, the clicky choice, a missing page, edited and empty notes, Replay and Stop during playback. Check that the status shows Qwen3, not keyword search.
