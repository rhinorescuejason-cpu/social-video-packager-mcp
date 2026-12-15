---
name: social-video-packager-mcp
description: Package any local video into 2026-compliant YouTube Shorts, Instagram Reels (loop + 4:5 cover), X (Twitter) Phoenix native MP4 (<=40fps, yuv420p, -14 LUFS), and TikTok specs via local FFmpeg with strict -n no-clobber safety.
license: MIT
upstream_projects:
  - https://github.com/rhinorescuejason-cpu/social-video-packager-mcp (MIT local FFmpeg MCP & CLI)
  - https://ffmpeg.org/ (Local FFmpeg/FFprobe CLI)
source: https://shortscutai.com/open-source
---

# Social Video Packager MCP Skill (YouTube Shorts, IG Reels & X Phoenix)

Use this skill when a user wants to ship one finished video cleanly across **YouTube Shorts**, **Instagram Reels**, **X (Twitter)**, and **TikTok** without suffering muddy X transcoding, Instagram 4:5 cover clipping, hashtag spam penalties, or YouTube Shorts first-3-second swipe-aways.

## Workflow
1. Call `audit_platform_specs` on the source video to see exact PASS/WARN/FAIL status across all 4 platforms.
2. Call `pack_x_native_video` for a crisp X native upload (`H.264 High`, `yuv420p`, `<=40fps`, `-14 LUFS`, `+faststart`, `-n`).
3. Call `pack_ig_reels_loop` to strip metadata, build a seamless loop MP4, and export a `1080×1350` (`4:5`) profile grid cover preview PNG.
4. Call `audit_shorts_first_3s` to inspect frames `0s–3s` for black/silent swipe-away killers.
5. Call `generate_platform_copy_pack` to generate YouTube Shorts (`<=58` char title), Instagram (`<=5` hashtags + DM-Send hook), and X Phoenix (link-free Post #1 + Reply #2 URL) copy.
