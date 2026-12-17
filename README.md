# openclaw-discord-image

Builds the OpenClaw gateway with its Discord and SearXNG plugins and publishes it as `ghcr.io/spyrospsarras/openclaw-discord`. Its history comes from [SpyrosPsarras/epaflix](https://github.com/SpyrosPsarras/epaflix), the homelab GitOps repo, which deploys it by pinned digest or version. Nothing here deploys anything.

The workflow in `.github/workflows/` tests every change and publishes only from `main`. Renovate keeps the dependencies current (`renovate.json`).
