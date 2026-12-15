import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  auditPlatformSpecs,
  auditShortsFirst3s,
  generatePlatformCopyPack,
  packIgReelsLoop,
  packXNativeVideo,
} from '../src/packager-engine.mjs';

const BIN = path.resolve(import.meta.dirname, '../bin/social-video-packager-mcp.mjs');

function makeSyntheticVerticalVideo(dir) {
  const out = path.join(dir, 'sample_916.mp4');
  execFileSync(
    'ffmpeg',
    [
      '-y', '-v', 'error',
      '-f', 'lavfi', '-i', 'testsrc2=size=1080x1920:rate=30:duration=4',
      '-f', 'lavfi', '-i', 'sine=frequency=440:duration=4',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-ar', '48000',
      out,
    ],
    { stdio: 'pipe' }
  );
  return out;
}

test('all 5 social video packager engine functions work end-to-end with -n no-clobber safety', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'svp-mcp-'));
  try {
    const vid = makeSyntheticVerticalVideo(tmp);

    // 1. Audit 4 platforms
    const audit = auditPlatformSpecs(vid);
    assert.equal(audit.platforms.length, 4);
    assert.equal(audit.platforms[0].status, 'PASS');
    assert.equal(audit.platforms[2].status, 'PASS');

    // 2. Pack X native video
    const xOut = path.join(tmp, 'x_ready.mp4');
    const xRes = packXNativeVideo(vid, { outputPath: xOut, maxFps: 30 });
    assert.ok(fs.existsSync(xOut));
    assert.equal(xRes.output.video.pixFmt, 'yuv420p');
    assert.throws(() => packXNativeVideo(vid, { outputPath: xOut }), /no-clobber/i);

    // 3. Pack IG Reels loop + 4:5 cover PNG
    const igLoop = path.join(tmp, 'ig_loop.mp4');
    const igCover = path.join(tmp, 'ig_cover.png');
    const igRes = packIgReelsLoop(vid, { outputPath: igLoop, coverOutPath: igCover, loopSec: 3.5 });
    assert.ok(fs.existsSync(igRes.loopVideoPath));
    assert.ok(fs.existsSync(igRes.cover4x5PngPath));

    // 4. YouTube Shorts first-3s hook strip
    const stripPng = path.join(tmp, 'shorts_3s.png');
    const sRes = auditShortsFirst3s(vid, { stripOutPath: stripPng });
    assert.ok(fs.existsSync(stripPng));
    assert.equal(sRes.pass, true);

    // 5. Cross-platform 2026 copy pack
    const copy = generatePlatformCopyPack({
      topic: 'FFmpeg Video QC',
      hook: 'Stop uploading blurry X videos',
      url: 'https://shortscutai.com/open-source',
      niche: 'video',
    });
    assert.equal(copy.youtubeShorts.titleUnder58Chars, true);
    assert.equal(copy.instagramReels.compliantUnder5Hashtags, true);
    assert.equal(copy.xPhoenix.post1HasExternalLink, false);
    assert.match(copy.xPhoenix.post2SelfReply, /shortscutai\.com/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('MCP stdio server responds to initialize, tools/list (5 tools), and tools/call', async () => {
  const child = spawn(process.execPath, [BIN, '--mcp'], { stdio: ['pipe', 'pipe', 'pipe'] });
  const responses = [];
  let buf = '';
  child.stdout.on('data', (chunk) => {
    buf += chunk.toString('utf8');
    const lines = buf.split('\n');
    buf = lines.pop();
    for (const line of lines) {
      if (line.trim()) responses.push(JSON.parse(line));
    }
  });

  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }) + '\n');
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }) + '\n');
  child.stdin.write(
    JSON.stringify({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'generate_platform_copy_pack', arguments: { topic: 'Shorts QC' } },
    }) + '\n'
  );
  child.stdin.end();

  await new Promise((resolve) => child.on('close', resolve));
  assert.equal(responses.length, 3);
  assert.equal(responses[0].result.serverInfo.name, 'social-video-packager-mcp');
  assert.equal(responses[1].result.tools.length, 5);
  const payload = JSON.parse(responses[2].result.content[0].text);
  assert.equal(payload.instagramReels.hashtagCount, 5);
});
