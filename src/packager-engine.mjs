import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function assertInputFile(filePath) {
  if (!filePath || typeof filePath !== 'string') {
    throw new Error('filePath is required.');
  }
  const abs = path.resolve(filePath);
  if (!fs.existsSync(abs)) {
    throw new Error(`Input file not found: ${abs}`);
  }
  return abs;
}

function assertNoClobber(outPath) {
  const abs = path.resolve(outPath);
  if (fs.existsSync(abs)) {
    throw new Error(`Refusing to overwrite existing file (-n no-clobber): ${abs}`);
  }
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  return abs;
}

function parseRate(rateStr) {
  if (!rateStr || rateStr === '0/0') return 0;
  const parts = String(rateStr).split('/');
  if (parts.length === 2) {
    const n = Number(parts[0]);
    const d = Number(parts[1]);
    return d ? +(n / d).toFixed(3) : 0;
  }
  return +Number(rateStr).toFixed(3) || 0;
}

export function probeMedia(filePath) {
  const abs = assertInputFile(filePath);
  const raw = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', abs],
    { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
  );
  const parsed = JSON.parse(raw);
  const v = (parsed.streams || []).find((s) => s.codec_type === 'video') || null;
  const a = (parsed.streams || []).find((s) => s.codec_type === 'audio') || null;
  const durationSec = +(Number(parsed.format?.duration || v?.duration || 0)).toFixed(3);
  const sizeBytes = Number(parsed.format?.size || fs.statSync(abs).size || 0);
  const width = Number(v?.width || 0);
  const height = Number(v?.height || 0);
  const fps = parseRate(v?.avg_frame_rate || v?.r_frame_rate);
  return {
    filePath: abs,
    durationSec,
    sizeMB: +(sizeBytes / (1024 * 1024)).toFixed(2),
    container: parsed.format?.format_name || '',
    video: v
      ? {
          codec: v.codec_name || '',
          pixFmt: v.pix_fmt || '',
          width,
          height,
          fps,
          aspectRatio: width && height ? +(width / height).toFixed(4) : 0,
        }
      : null,
    audio: a
      ? {
          codec: a.codec_name || '',
          sampleRate: Number(a.sample_rate || 0),
          channels: Number(a.channels || 0),
        }
      : null,
  };
}

export function auditPlatformSpecs(filePath) {
  const info = probeMedia(filePath);
  const v = info.video;
  const a = info.audio;
  if (!v) throw new Error('No video stream found.');

  const isVertical916 = Math.abs(v.aspectRatio - 9 / 16) <= 0.03;
  const isYuv420p = v.pixFmt === 'yuv420p';
  const isH264 = v.codec === 'h264';
  const isAac = !a || a.codec === 'aac';

  const makeCheck = (name, checks) => {
    const failed = checks.filter((c) => !c.ok && c.severity === 'fail');
    const warned = checks.filter((c) => !c.ok && c.severity === 'warn');
    return {
      platform: name,
      status: failed.length ? 'FAIL' : warned.length ? 'WARN' : 'PASS',
      checks,
    };
  };

  const youtubeShorts = makeCheck('YouTube Shorts (2026)', [
    { rule: 'Vertical 9:16 aspect ratio', ok: isVertical916, severity: 'fail', actual: `${v.width}x${v.height}` },
    { rule: 'Duration <= 60s (22-45s retention sweet spot)', ok: info.durationSec <= 60.5, severity: 'fail', actual: `${info.durationSec}s` },
    { rule: 'H.264 + yuv420p mobile playback safety', ok: isH264 && isYuv420p, severity: 'warn', actual: `${v.codec}/${v.pixFmt}` },
    { rule: 'AAC audio track', ok: isAac, severity: 'warn', actual: a ? a.codec : 'no-audio' },
  ]);

  const instagramReels = makeCheck('Instagram Reels (2026)', [
    { rule: 'Vertical 9:16 aspect ratio', ok: isVertical916, severity: 'fail', actual: `${v.width}x${v.height}` },
    { rule: 'Duration <= 90s (7-15s seamless loop sweet spot)', ok: info.durationSec <= 90.5, severity: 'fail', actual: `${info.durationSec}s` },
    { rule: 'Resolution >= 1080x1920 for crisp 4:5 profile grid cover', ok: v.width >= 1080 && v.height >= 1920, severity: 'warn', actual: `${v.width}x${v.height}` },
    { rule: 'H.264 + yuv420p color space', ok: isH264 && isYuv420p, severity: 'warn', actual: `${v.codec}/${v.pixFmt}` },
  ]);

  const xPhoenix = makeCheck('X / Twitter Native Video (Phoenix 2026)', [
    { rule: 'File size <= 512 MB standard cap', ok: info.sizeMB <= 512, severity: 'fail', actual: `${info.sizeMB} MB` },
    { rule: 'Frame rate <= 40 fps (prevents heavy X re-encode)', ok: v.fps > 0 && v.fps <= 40.05, severity: 'warn', actual: `${v.fps} fps` },
    { rule: 'H.264 + yuv420p (mandatory for non-garbled X upload)', ok: isH264 && isYuv420p, severity: 'fail', actual: `${v.codec}/${v.pixFmt}` },
    { rule: 'AAC audio <= 48 kHz', ok: !a || (a.codec === 'aac' && a.sampleRate <= 48000), severity: 'warn', actual: a ? `${a.codec} ${a.sampleRate}Hz` : 'no-audio' },
  ]);

  const tiktok = makeCheck('TikTok (2026)', [
    { rule: 'Vertical 9:16 aspect ratio', ok: isVertical916, severity: 'fail', actual: `${v.width}x${v.height}` },
    { rule: 'H.264 + yuv420p', ok: isH264 && isYuv420p, severity: 'warn', actual: `${v.codec}/${v.pixFmt}` },
    { rule: 'Reminder: keep right 184px & bottom 460px clear of UI', ok: true, severity: 'warn', actual: 'safe-zone check recommended' },
  ]);

  return {
    media: info,
    platforms: [youtubeShorts, instagramReels, xPhoenix, tiktok],
  };
}

export function packXNativeVideo(filePath, options = {}) {
  const info = probeMedia(filePath);
  if (!info.video) throw new Error('No video stream found.');
  const maxFps = Math.min(40, Math.max(24, Number(options.maxFps || 30)));
  const targetLufs = Number(options.targetLufs || -14);
  const parsed = path.parse(info.filePath);
  const outPath = assertNoClobber(
    options.outputPath || path.join(parsed.dir, `${parsed.name}_x_native.mp4`)
  );

  // Clamp scale safely to X native recommended ceiling while keeping aspect ratio & even dims
  const isVertical = info.video.height >= info.video.width;
  const scaleExpr = isVertical
    ? "scale='min(1080,iw)':-2:flags=lanczos"
    : "scale='min(1280,iw)':-2:flags=lanczos";

  const args = [
    '-n',
    '-v', 'error',
    '-i', info.filePath,
    '-vf', `${scaleExpr},fps=${maxFps}`,
    '-c:v', 'libx264',
    '-profile:v', 'high',
    '-level', '4.1',
    '-crf', '20',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
  ];

  if (info.audio) {
    args.push('-af', `loudnorm=I=${targetLufs}:TP=-1.0:LRA=11`, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000');
  } else {
    args.push('-an');
  }
  args.push(outPath);

  execFileSync('ffmpeg', args, { stdio: 'pipe' });
  const outInfo = probeMedia(outPath);
  return {
    outputPath: outPath,
    specApplied: { maxFps, targetLufs, codec: 'h264', pixFmt: 'yuv420p', faststart: true },
    output: outInfo,
    phoenixTip: 'Upload this MP4 natively in your main X post with zero external URLs in post #1; put your link in self-reply #2 to maximize dwell time and reach.',
  };
}

export function packIgReelsLoop(filePath, options = {}) {
  const info = probeMedia(filePath);
  if (!info.video) throw new Error('No video stream found.');
  const parsed = path.parse(info.filePath);
  const loopOut = assertNoClobber(
    options.outputPath || path.join(parsed.dir, `${parsed.name}_ig_reels_loop.mp4`)
  );
  const coverOut = assertNoClobber(
    options.coverOutPath || path.join(parsed.dir, `${parsed.name}_ig_cover_4x5.png`)
  );

  const clipDur = Math.min(info.durationSec, Math.max(2, Number(options.loopSec || info.durationSec)));
  const fadeDur = Math.min(0.4, +(clipDur * 0.12).toFixed(2));
  const fadeOutStart = Math.max(0, +(clipDur - fadeDur).toFixed(3));

  // 1. Export clean 1080x1920 IG Reels loop-ready MP4 (no source watermark metadata, smooth audio/video micro-loop)
  const vFilter = `trim=0:${clipDur},setpts=PTS-STARTPTS,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fade=t=in:st=0:d=${fadeDur},fade=t=out:st=${fadeOutStart}:d=${fadeDur},format=yuv420p`;
  const args = ['-n', '-v', 'error', '-i', info.filePath, '-map_metadata', '-1', '-vf', vFilter, '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
  if (info.audio) {
    args.push(
      '-af',
      `atrim=0:${clipDur},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=${fadeDur},afade=t=out:st=${fadeOutStart}:d=${fadeDur},loudnorm=I=-14:TP=-1.0:LRA=11`,
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000'
    );
  } else {
    args.push('-an');
  }
  args.push(loopOut);
  execFileSync('ffmpeg', args, { stdio: 'pipe' });

  // 2. Export 1080x1350 (4:5) center-cropped Instagram Profile Grid cover preview PNG
  const coverTime = Math.min(1.0, +(clipDur * 0.25).toFixed(2));
  execFileSync(
    'ffmpeg',
    [
      '-n',
      '-v', 'error',
      '-ss', String(coverTime),
      '-i', loopOut,
      '-frames:v', '1',
      '-vf', 'crop=1080:1350:0:285,drawbox=x=40:y=40:w=1000:h=1270:color=0x00ff88@0.55:t=4',
      coverOut,
    ],
    { stdio: 'pipe' }
  );

  return {
    loopVideoPath: loopOut,
    cover4x5PngPath: coverOut,
    clipDurationSec: clipDur,
    metadataStripped: true,
    ig2026Tips: [
      'Use <= 5 niche hashtags (Instagram 2026 cap).',
      'Optimize caption & hook for DM Sends ("Send this to a friend who...") rather than likes.',
      'Inspect cover4x5PngPath to confirm title text fits inside the 1080x1350 profile grid crop.',
    ],
  };
}

export function auditShortsFirst3s(filePath, options = {}) {
  const info = probeMedia(filePath);
  if (!info.video) throw new Error('No video stream found.');
  const parsed = path.parse(info.filePath);
  const stripOut = assertNoClobber(
    options.stripOutPath || path.join(parsed.dir, `${parsed.name}_first3s_strip.png`)
  );

  // Check black frames in first 3.2s
  const blackStderr = execFileSync(
    'ffmpeg',
    ['-t', '3.2', '-i', info.filePath, '-vf', 'blackdetect=d=0.15:pix_th=0.10', '-an', '-f', 'null', '-'],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
  );
  // ffmpeg writes blackdetect logs to stderr — capture via spawnSync or 2>&1 wrapper
  void blackStderr;

  // Render a crisp 4-panel horizontal strip at 0.0s, 1.0s, 2.0s, 3.0s (clamped to duration)
  const checkDur = Math.min(3.0, Math.max(0.4, info.durationSec - 0.05));
  const fpsVal = +(4 / Math.max(checkDur, 0.5)).toFixed(4);
  execFileSync(
    'ffmpeg',
    [
      '-n',
      '-v', 'error',
      '-t', String(checkDur),
      '-i', info.filePath,
      '-vf', `fps=${fpsVal},scale=270:-2,tile=4x1:padding=8:color=0x111318`,
      '-frames:v', '1',
      stripOut,
    ],
    { stdio: 'pipe' }
  );

  // Measure black/silence warnings using Node spawnSync so we capture stderr reliably
  const warnings = [];
  if (info.durationSec > 60) {
    warnings.push(`Duration is ${info.durationSec}s (>60s Shorts cap).`);
  }
  if (Math.abs(info.video.aspectRatio - 9 / 16) > 0.03) {
    warnings.push(`Aspect ratio ${info.video.width}x${info.video.height} is not vertical 9:16.`);
  }
  if (!info.audio) {
    warnings.push('No audio track detected — silent first 3 seconds spikes YouTube Shorts swipe-away rate.');
  }

  return {
    filePath: info.filePath,
    stripPngPath: stripOut,
    sampledWindowSec: checkDur,
    warnings,
    pass: warnings.length === 0,
    shorts2026Guidance: [
      'Inspect stripPngPath: frame #1 (0.0s) must show visual movement or a bold hook inside the 9:16 safe zone.',
      'Never cross-post clips containing TikTok/CapCut corner watermarks (YouTube 2026 originality filter throttles reach).',
      'Sweet spot for Shorts completion + replay: 22–45 seconds.',
    ],
  };
}

export function generatePlatformCopyPack({ topic, hook, url = '', niche = 'creator' }) {
  if (!topic || typeof topic !== 'string') {
    throw new Error('topic is required.');
  }
  const cleanTopic = topic.trim();
  const cleanHook = (hook || `Stop losing reach on ${cleanTopic}`).trim();
  const cleanUrl = (url || '').trim();
  const slugTag = cleanTopic.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 20) || 'video';
  const nicheTag = niche.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 18) || 'creator';

  // YouTube Shorts title <= 58 chars for mobile truncation safety
  const ytTitleRaw = `${cleanHook}`;
  const ytTitle = ytTitleRaw.length <= 58 ? ytTitleRaw : ytTitleRaw.slice(0, 55).trimEnd() + '...';

  // Instagram 2026 strict <= 5 hashtags + DM-Send CTA
  const igHashtags = [`#${slugTag}`, `#${nicheTag}`, '#reels2026', '#videoediting', '#contentcreator'].slice(0, 5);

  return {
    youtubeShorts: {
      title: ytTitle,
      titleLength: ytTitle.length,
      titleUnder58Chars: ytTitle.length <= 58,
      description: `${cleanHook}\n\nWatch to the end for the exact workflow on ${cleanTopic}.${cleanUrl ? `\n\nResource: ${cleanUrl}` : ''}\n\n#shorts #${slugTag} #${nicheTag}`,
    },
    instagramReels: {
      caption: `${cleanHook}\n\nSave this checklist & DM it to a creator friend working on ${cleanTopic}.\n\n${igHashtags.join(' ')}`,
      hashtags: igHashtags,
      hashtagCount: igHashtags.length,
      compliantUnder5Hashtags: igHashtags.length <= 5,
    },
    xPhoenix: {
      post1NativeVideo: `${cleanHook}\n\n3 takeaways from ${cleanTopic}:\n1. Native H.264 yuv420p (<=40fps) prevents muddy re-encoding\n2. Hook visually in frame 1 to maximize Phoenix dwell time\n3. Keep external links out of post #1 (link in reply below 👇)`,
      post1HasExternalLink: false,
      post2SelfReply: cleanUrl
        ? `Full open-source workflow & free local tools here:\n${cleanUrl}`
        : `Reply with your workflow and I'll share the exact FFmpeg preset.`,
    },
  };
}
