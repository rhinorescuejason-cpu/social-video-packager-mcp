import readline from 'node:readline';
import {
  auditPlatformSpecs,
  auditShortsFirst3s,
  generatePlatformCopyPack,
  packIgReelsLoop,
  packXNativeVideo,
} from './packager-engine.mjs';

export const SERVER_INFO = {
  name: 'social-video-packager-mcp',
  version: '0.1.0',
};

export const TOOLS = [
  {
    name: 'audit_platform_specs',
    description:
      'Audit any local video against 2026 YouTube Shorts, Instagram Reels, X (Twitter) Phoenix, and TikTok technical specs (aspect ratio, duration, fps <=40, H.264/yuv420p, <=512MB, AAC audio).',
    inputSchema: {
      type: 'object',
      properties: {
        filePath: { type: 'string', description: 'Path to local MP4/MOV/MKV video file.' },
      },
      required: ['filePath'],
    },
  },
  {
    name: 'pack_x_native_video',
    description:
      'Transcode a local video into X (Twitter) Phoenix 2026 native upload spec (H.264 High, yuv420p, <=40fps, -14 LUFS, +faststart, -n no-clobber) so X does not crush playback quality.',
    inputSchema: {
      type: 'object',
      properties: {
        filePath: { type: 'string', description: 'Path to local source video.' },
        outputPath: { type: 'string', description: 'Optional non-existing MP4 output path.' },
        maxFps: { type: 'number', description: 'Target FPS clamped 24-40 (default: 30).' },
        targetLufs: { type: 'number', description: 'Target loudness in LUFS (default: -14).' },
      },
      required: ['filePath'],
    },
  },
  {
    name: 'pack_ig_reels_loop',
    description:
      'Package a vertical clip for Instagram Reels 2026: strips metadata, applies smooth loop micro-fades + -14 LUFS (-n no-clobber), and exports a 1080x1350 (4:5) profile grid cover preview PNG.',
    inputSchema: {
      type: 'object',
      properties: {
        filePath: { type: 'string', description: 'Path to local source video.' },
        outputPath: { type: 'string', description: 'Optional non-existing MP4 loop output path.' },
        coverOutPath: { type: 'string', description: 'Optional non-existing 4:5 PNG cover output path.' },
        loopSec: { type: 'number', description: 'Optional clip duration in seconds (default: full duration).' },
      },
      required: ['filePath'],
    },
  },
  {
    name: 'audit_shorts_first_3s',
    description:
      'Audit a YouTube Shorts video for 2026 first-3-second swipe-away killers and export a 4-frame 0s-3s visual hook inspection strip PNG (-n no-clobber).',
    inputSchema: {
      type: 'object',
      properties: {
        filePath: { type: 'string', description: 'Path to local Shorts video.' },
        stripOutPath: { type: 'string', description: 'Optional non-existing PNG strip output path.' },
      },
      required: ['filePath'],
    },
  },
  {
    name: 'generate_platform_copy_pack',
    description:
      'Generate 2026 algorithm-compliant publishing metadata for YouTube Shorts (<=58 char title), Instagram Reels (<=5 hashtags + DM-send hook), and X Phoenix (link-free post #1 + self-reply URL).',
    inputSchema: {
      type: 'object',
      properties: {
        topic: { type: 'string', description: 'Core video topic.' },
        hook: { type: 'string', description: 'Opening hook or headline.' },
        url: { type: 'string', description: 'Optional destination URL (placed in X self-reply #2).' },
        niche: { type: 'string', description: 'Creator niche keyword (default: creator).' },
      },
      required: ['topic'],
    },
  },
];

export async function handleToolCall(name, args = {}) {
  switch (name) {
    case 'audit_platform_specs':
      return auditPlatformSpecs(args.filePath);
    case 'pack_x_native_video':
      return packXNativeVideo(args.filePath, args);
    case 'pack_ig_reels_loop':
      return packIgReelsLoop(args.filePath, args);
    case 'audit_shorts_first_3s':
      return auditShortsFirst3s(args.filePath, args);
    case 'generate_platform_copy_pack':
      return generatePlatformCopyPack(args);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

export function startMcpServer() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let req;
    try {
      req = JSON.parse(trimmed);
    } catch {
      return;
    }
    const { id, method, params } = req;
    if (method === 'notifications/initialized' || id === undefined) return;
    try {
      if (method === 'initialize') {
        send({
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: params?.protocolVersion || '2024-11-05',
            capabilities: { tools: {} },
            serverInfo: SERVER_INFO,
          },
        });
      } else if (method === 'tools/list') {
        send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
      } else if (method === 'tools/call') {
        const data = await handleToolCall(params?.name, params?.arguments || {});
        send({
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] },
        });
      } else if (method === 'ping') {
        send({ jsonrpc: '2.0', id, result: {} });
      } else {
        send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
      }
    } catch (err) {
      send({
        jsonrpc: '2.0',
        id,
        result: { isError: true, content: [{ type: 'text', text: `Error: ${err.message}` }] },
      });
    }
  });
}
