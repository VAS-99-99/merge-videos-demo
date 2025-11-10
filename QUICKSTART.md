# Quick Start Guide

## Prerequisites Check

Before starting, verify you have everything installed:

```bash
# Check Node.js (should be v14+)
node --version

# Check FFmpeg (REQUIRED - install if missing)
ffmpeg -version
```

### Installing FFmpeg

If FFmpeg is not installed:

**macOS:**
```bash
brew install ffmpeg
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install ffmpeg
```

**Windows (Chocolatey):**
```bash
choco install ffmpeg
```

**Windows (Manual):**
1. Download from https://ffmpeg.org/download.html
2. Extract to C:\ffmpeg
3. Add C:\ffmpeg\bin to PATH

## Start the Server

```bash
npm start
```

You should see:
```
🚀 Video Merge Server running on port 3000
📁 Downloads: /path/to/merge-videos/downloads
📁 Outputs: /path/to/merge-videos/outputs
📁 Temp: /path/to/merge-videos/temp
🧹 Cleanup scheduled every hour
```

## Test the Server

### 1. Health Check

```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2025-01-10T...",
  "uptime": 10.5
}
```

### 2. Merge Videos

Replace with your actual video URLs:

```bash
curl -X POST http://localhost:3000/merge-videos \
  -H "Content-Type: application/json" \
  -d '{
    "videos": [
      "https://your-domain.com/video1.mp4",
      "https://your-domain.com/video2.mp4",
      "https://your-domain.com/video3.mp4"
    ]
  }' \
  --output merged_video.mp4
```

### 3. Using the Node.js Client

```javascript
const { mergeVideos } = require('./example-usage');

const videoUrls = [
  'https://example.com/video1.mp4',
  'https://example.com/video2.mp4'
];

mergeVideos(videoUrls, './output.mp4')
  .then(() => console.log('Done!'))
  .catch(err => console.error(err));
```

## Common Issues

### "FFmpeg not found"

**Problem:** FFmpeg is not installed or not in PATH

**Solution:**
```bash
# Verify FFmpeg is accessible
ffmpeg -version

# If not found, install it (see above)
```

### "Port 3000 already in use"

**Problem:** Another process is using port 3000

**Solution:**
```bash
# Use a different port
PORT=8080 npm start
```

### "Failed to download video"

**Problem:** Video URL is invalid or unreachable

**Solution:**
- Verify the URL is accessible in your browser
- Check if the URL requires authentication
- Ensure the server has internet access

### Videos won't merge

**Problem:** "Impossible to open" error from FFmpeg

**Solution:**
- Ensure all videos are the same format (same codec/resolution)
- For mixed formats, the server will need to re-encode (slower)
- Check that URLs point to actual video files, not HTML pages

## Production Deployment

### Using PM2

```bash
# Install PM2
npm install -g pm2

# Start with PM2
pm2 start server.js --name video-merge-server

# View logs
pm2 logs video-merge-server

# Stop
pm2 stop video-merge-server
```

### Using Docker

Create `Dockerfile`:
```dockerfile
FROM node:18-alpine
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

Build and run:
```bash
docker build -t video-merge-server .
docker run -p 3000:3000 -v $(pwd)/outputs:/app/outputs video-merge-server
```

## API Reference

### POST /merge-videos

Merge multiple videos into one.

**Request:**
```json
{
  "videos": ["url1", "url2", "url3"]
}
```

**Response:**
- Status: 200
- Content-Type: video/mp4
- Body: Binary MP4 video stream

**Errors:**
- 400: Invalid request (missing videos array, less than 2 videos)
- 500: Processing error (download failed, FFmpeg error, etc.)

### GET /health

Check server health.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2025-01-10T12:00:00.000Z",
  "uptime": 3600.5
}
```

### GET /

Get service information.

**Response:**
```json
{
  "service": "Video Merge Server",
  "version": "1.0.0",
  "endpoints": {
    "merge": "POST /merge-videos",
    "health": "GET /health"
  }
}
```

## Next Steps

- Read the full [README.md](README.md) for detailed documentation
- Check [example-usage.js](example-usage.js) for Node.js client examples
- Modify `server.js` to add authentication, rate limiting, etc.
- Set up monitoring and logging for production use

## Support

- FFmpeg Documentation: https://ffmpeg.org/documentation.html
- Node.js Streams: https://nodejs.org/api/stream.html
- Express.js: https://expressjs.com/
