FROM node:22-alpine

LABEL io.modelcontextprotocol.server.name="io.github.rhinorescuejason-cpu/social-video-packager-mcp"
LABEL org.opencontainers.image.source="https://github.com/rhinorescuejason-cpu/social-video-packager-mcp"
LABEL org.opencontainers.image.description="Zero-dependency local FFmpeg MCP Server & CLI packaging videos for YouTube Shorts, Instagram Reels, X Phoenix & TikTok"
LABEL org.opencontainers.image.licenses="MIT"

RUN apk add --no-cache ffmpeg

WORKDIR /app
COPY package.json ./
COPY bin ./bin
COPY src ./src

ENTRYPOINT ["node", "/app/bin/social-video-packager-mcp.mjs", "--mcp"]
