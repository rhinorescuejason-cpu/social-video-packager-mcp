# social-video-packager-mcp

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-rhinorescuejason-cpu-social-video-packager-mcp-1a724699/badge.svg)](https://www.tensorblock.co/mcp/servers/github-rhinorescuejason-cpu-social-video-packager-mcp-1a724699)

[![CI](https://github.com/rhinorescuejason-cpu/social-video-packager-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/rhinorescuejason-cpu/social-video-packager-mcp/actions/workflows/ci.yml)
[![GitHub stars](https://img.shields.io/github/stars/rhinorescuejason-cpu/social-video-packager-mcp?style=social)](https://github.com/rhinorescuejason-cpu/social-video-packager-mcp/stargazers)
[![Glama MCP Server](https://glama.ai/mcp/servers/rhinorescuejason-cpu/social-video-packager-mcp/badges/score.svg)](https://glama.ai/mcp/servers/rhinorescuejason-cpu/social-video-packager-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)

**Turn one master video into 2026-compliant native upload packages for YouTube Shorts, Instagram Reels, X (Twitter) Phoenix, and TikTok — 100% locally via FFmpeg with zero npm dependencies and strict `-n` no-clobber writes.**

<p align="center">
  <img src="assets/demo-preview.svg" width="840" alt="social-video-packager-mcp YouTube Shorts, Instagram Reels, X Phoenix & TikTok packager" />
</p>

## Why This Exists (2026 Platform Rules)

Cross-posting the exact same raw export everywhere tanks reach in late 2026:
- **X (Twitter) Phoenix Algorithm:** Punishes external links in Post #1 and turns >40fps or non-`yuv420p` uploads into muddy re-encodes.
- **Instagram Reels:** Enforces a **5-hashtag cap**, prioritizes **DM Sends** over likes, and crops your vertical cover to **4:5 (`1080×1350`)** on your profile grid.
- **YouTube Shorts:** Aggressively filters watermarked re-uploads and kills distribution when the **first 3 seconds** open with black/silent dead frames.

`social-video-packager-mcp` gives **Claude Code**, **Codex (GPT-6.3 Astra)**, and **Cursor** 5 deterministic local tools to fix all of these before you publish.

---

## MCP Server Setup (Claude Code / Codex / Cursor)

```bash
git clone https://github.com/rhinorescuejason-cpu/social-video-packager-mcp.git
claude mcp add social-video-packager -- node /path/to/social-video-packager-mcp/bin/social-video-packager-mcp.mjs --mcp
```

| MCP Tool | What It Does |
| :--- | :--- |
| `audit_platform_specs` | Audits any MP4/MOV against 2026 YouTube Shorts, IG Reels, X Phoenix (`<=40fps`, `yuv420p`, `<=512MB`) & TikTok specs |
| `pack_x_native_video` | Transcodes crisp X/Twitter native MP4 (`H.264 High`, `yuv420p`, `<=40fps`, `-14 LUFS`, `+faststart`, `-n` no-clobber) |
| `pack_ig_reels_loop` | Strips source metadata, builds a seamless A/V loop MP4 + exports a `1080×1350` (`4:5`) profile grid cover preview PNG |
| `audit_shorts_first_3s` | Audits first 3s swipe-away risk & renders a 4-frame `0s–3s` visual hook inspection strip PNG |
| `generate_platform_copy_pack` | Formats 2026-compliant metadata: YouTube title `<=58` chars, IG `<=5` hashtags + DM-Send CTA, X link-free Post #1 + Reply #2 |

---

## CLI Quick Start

```bash
cd social-video-packager-mcp
npm test

# 1. Audit one clip across all 4 platforms
node ./bin/social-video-packager-mcp.mjs audit clip.mp4

# 2. Export crisp X (Twitter) Phoenix native MP4
node ./bin/social-video-packager-mcp.mjs pack-x clip.mp4 --fps 30 --out out/clip_x.mp4

# 3. Export Instagram Reels loop + 4:5 (1080x1350) profile cover PNG
node ./bin/social-video-packager-mcp.mjs pack-ig clip.mp4 --loop-sec 12 --out out/clip_ig.mp4 --cover out/cover_4x5.png

# 4. Inspect YouTube Shorts first 3 seconds (4-frame strip PNG)
node ./bin/social-video-packager-mcp.mjs shorts-3s clip.mp4 --out out/shorts_first3s.png

# 5. Generate 2026 platform copy pack
node ./bin/social-video-packager-mcp.mjs copy-pack --topic "Local FFmpeg QC" --url "https://shortscutai.com/open-source"
```

---

## Companion ShortsCutAI Open-Source Video Suite (MIT)

- [`video-contact-sheet-mcp`](https://github.com/rhinorescuejason-cpu/video-contact-sheet-mcp) (Glama A · Official MCP Registry) — Low-token `3×3/4×4` contact sheets & `VIDEO.md` timelines
- [`video-qc-mcp`](https://github.com/rhinorescuejason-cpu/video-qc-mcp) (Glama A · Official MCP Registry) — Stream QC, `-14 LUFS` & `9:16` safe-zone proofs
- [`podcast-srt-mcp`](https://github.com/rhinorescuejason-cpu/podcast-srt-mcp) (Glama A · Official MCP Registry) — SRT/VTT cleaner, viral hooks & safe-zone `.ass`
- [`astra-video-guard`](https://github.com/rhinorescuejason-cpu/astra-video-guard) (Glama A · Official MCP Registry) — GPT-6.3 Astra 272K/512MB guard & A/V sync audit
- [`video-edl-nle-mcp`](https://github.com/rhinorescuejason-cpu/video-edl-nle-mcp) (Glama A · Official MCP Registry) — AI JSON EDL → DaVinci / Premiere / FCPXML
- [`shorts-explainer-kit`](https://github.com/rhinorescuejason-cpu/shorts-explainer-kit) ([Interactive Live Demo](https://rhinorescuejason-cpu.github.io/shorts-explainer-kit/)) — 6 pure HTML/CSS/JS `9:16` safe-zone explainer scenes
- **Web Hub & 14 Free Local Creator Tools:** https://shortscutai.com/open-source

## Glama MCP Server Listing

[![social-video-packager-mcp MCP server](https://glama.ai/mcp/servers/rhinorescuejason-cpu/social-video-packager-mcp/badges/score.svg)](https://glama.ai/mcp/servers/rhinorescuejason-cpu/social-video-packager-mcp)

Official Glama listing & inspection details: https://glama.ai/mcp/servers/rhinorescuejason-cpu/social-video-packager-mcp

## Support

If `social-video-packager-mcp` saved you export time, please consider giving it a ⭐ on [GitHub](https://github.com/rhinorescuejason-cpu/social-video-packager-mcp) — it helps others discover the project!

## License

[MIT](LICENSE)
