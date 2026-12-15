import {
  auditPlatformSpecs,
  auditShortsFirst3s,
  generatePlatformCopyPack,
  packIgReelsLoop,
  packXNativeVideo,
} from './packager-engine.mjs';

function parseFlags(args) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const key = args[i].slice(2);
      const next = args[i + 1];
      if (next && !next.startsWith('--')) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = true;
      }
    } else {
      positional.push(args[i]);
    }
  }
  return { positional, flags };
}

export async function runCli(argv) {
  const [cmd, ...rest] = argv;
  const { positional, flags } = parseFlags(rest);
  if (!cmd || cmd === '--help' || cmd === '-h') {
    console.log(`social-video-packager-mcp v0.1.0 (MIT, zero dependencies)
Usage:
  social-video-packager-mcp --mcp
  social-video-packager-mcp audit <video.mp4>
  social-video-packager-mcp pack-x <video.mp4> [--out x_out.mp4] [--fps 30]
  social-video-packager-mcp pack-ig <video.mp4> [--out ig.mp4] [--cover cover.png] [--loop-sec 12]
  social-video-packager-mcp shorts-3s <video.mp4> [--out strip.png]
  social-video-packager-mcp copy-pack --topic "FFmpeg Video QC" [--hook "..."] [--url "https://..."]`);
    return;
  }

  let out;
  if (cmd === 'audit') {
    out = auditPlatformSpecs(positional[0]);
  } else if (cmd === 'pack-x') {
    out = packXNativeVideo(positional[0], { outputPath: flags.out, maxFps: flags.fps });
  } else if (cmd === 'pack-ig') {
    out = packIgReelsLoop(positional[0], {
      outputPath: flags.out,
      coverOutPath: flags.cover,
      loopSec: flags['loop-sec'],
    });
  } else if (cmd === 'shorts-3s') {
    out = auditShortsFirst3s(positional[0], { stripOutPath: flags.out });
  } else if (cmd === 'copy-pack') {
    out = generatePlatformCopyPack({
      topic: flags.topic || positional[0],
      hook: flags.hook,
      url: flags.url,
      niche: flags.niche,
    });
  } else {
    throw new Error(`Unknown command: ${cmd}`);
  }
  console.log(JSON.stringify(out, null, 2));
}
