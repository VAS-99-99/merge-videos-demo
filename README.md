# Video Merge Server

A production-ready Node.js + Express server application that merges multiple videos using FFmpeg. Upload video URLs via webhook, get a merged MP4 video in response.

## Quick Deploy (Zero Setup Required)

Deploy to the cloud in 60 seconds with FFmpeg pre-installed. No local setup needed!

### Option 1: Railway.app (Recommended - Easiest)

[![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/template/new)

1. Click "Deploy on Railway" button above (or connect your GitHub repo)
2. Railway will automatically detect the `railway.json` config
3. Click "Deploy" - FFmpeg is automatically installed via Docker
4. Get your public URL (e.g., `https://your-app.railway.app`)
5. Done! Start merging videos immediately

**Why Railway?**
- Automatic HTTPS
- Zero configuration needed
- 500 hours free monthly
- Built-in health checks
- One-click deploy from GitHub

### Option 2: Render.com

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy)

1. Click "Deploy to Render" button above
2. Connect your GitHub repository
3. Render will use `render.yaml` for automatic configuration
4. Choose "Starter" or "Standard" plan
5. Click "Create Web Service"
6. FFmpeg is automatically installed via Docker
7. Your service URL will be `https://your-app.onrender.com`

**Free Tier:** 750 hours/month free (enough for testing)

### Option 3: Fly.io

1. Install Fly CLI: `curl -L https://fly.io/install.sh | sh`
2. Login: `fly auth login`
3. Deploy: `fly launch --config fly.toml`
4. Confirm and deploy
5. Get URL: `fly apps open`

**Free Tier:** 3 shared VMs with 256MB RAM each

### Deployment Features

All platforms include:
- FFmpeg pre-installed in Docker image
- Automatic health checks (`/health` endpoint)
- Environment variable support (PORT)
- HTTPS encryption
- Auto-scaling capabilities
- Zero manual setup required

### Test Your Deployment

Once deployed, test your service immediately:

```bash
# Replace YOUR_DEPLOYMENT_URL with your actual URL
curl https://YOUR_DEPLOYMENT_URL/health

# Should return:
# {"status":"healthy","timestamp":"2025-01-10T12:00:00.000Z","uptime":123.45}
```

Test video merging (replace with your URL):

```bash
curl -X POST https://YOUR_DEPLOYMENT_URL/merge-videos \
  -H "Content-Type: application/json" \
  -d '{
    "videos": [
      "https://sample-videos.com/video1.mp4",
      "https://sample-videos.com/video2.mp4"
    ]
  }' \
  --output merged_video.mp4
```

## Features

- **Webhook-based video merging**: Send video URLs, receive merged MP4
- **Sequential concatenation**: Videos are merged in the order provided
- **Concurrent request handling**: Multiple merge operations can run simultaneously
- **Automatic cleanup**: Videos older than 24 hours are auto-deleted
- **Robust error handling**: Descriptive error messages for all failure scenarios
- **Streaming response**: Efficient video delivery via streaming
- **Health checks**: Monitor server status

## Prerequisites

Before running this server, you must have:

1. **Node.js** (v14 or higher)
   ```bash
   node --version
   ```

2. **FFmpeg** installed on your system
   ```bash
   # macOS
   brew install ffmpeg

   # Ubuntu/Debian
   sudo apt update
   sudo apt install ffmpeg

   # Windows (using Chocolatey)
   choco install ffmpeg

   # Verify installation
   ffmpeg -version
   ```

## Installation

1. Clone or download this project:
   ```bash
   cd merge-videos
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

## Usage

### Start the Server

```bash
npm start
```

For development with auto-restart:
```bash
npm run dev
```

The server will start on `http://localhost:3000` (or the port specified in `PORT` environment variable).

### API Endpoints

#### 1. Merge Videos (POST /merge-videos)

Merge multiple videos into a single MP4 file.

**Request:**
```bash
curl -X POST http://localhost:3000/merge-videos \
  -H "Content-Type: application/json" \
  -d '{
    "videos": [
      "https://example.com/video1.mp4",
      "https://example.com/video2.mp4",
      "https://example.com/video3.mp4"
    ]
  }' \
  --output merged_video.mp4
```

**Request Body:**
```json
{
  "videos": [
    "https://example.com/video1.mp4",
    "https://example.com/video2.mp4"
  ]
}
```

**Response:**
- Success: Streams the merged MP4 video file
- Content-Type: `video/mp4`
- Content-Disposition: `attachment; filename="merged_[requestId].mp4"`

**Error Responses:**

```json
// 400 - Invalid request
{
  "error": "Invalid request",
  "message": "Request body must contain a \"videos\" array with at least one URL"
}

// 400 - Not enough videos
{
  "error": "Invalid request",
  "message": "At least 2 videos are required for merging"
}

// 500 - Processing error
{
  "error": "Video merge failed",
  "message": "Failed to download video from https://...: ..."
}
```

#### 2. Health Check (GET /health)

Check server status.

**Request:**
```bash
curl http://localhost:3000/health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2025-01-10T12:00:00.000Z",
  "uptime": 3600.5
}
```

#### 3. Service Info (GET /)

Get service information.

**Request:**
```bash
curl http://localhost:3000/
```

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

## How It Works

1. **Receive Request**: Server receives video URLs via POST request
2. **Download Videos**: Downloads all videos sequentially to `downloads/` directory
3. **Create Concat File**: Generates FFmpeg concat demuxer file listing videos in order
4. **Merge Videos**: Uses FFmpeg to concatenate videos using the concat demuxer
5. **Stream Response**: Streams the merged MP4 back to the client
6. **Cleanup**: Deletes downloaded source files immediately after sending response
7. **Scheduled Cleanup**: Cron job runs hourly to delete files older than 24 hours

## Configuration

### Environment Variables

- `PORT`: Server port (default: 3000)

Example:
```bash
PORT=8080 npm start
```

### Directory Structure

```
merge-videos/
├── downloads/       # Temporary storage for downloaded videos
├── outputs/         # Merged video outputs (auto-deleted after 24h)
├── temp/            # Temporary concat files
├── server.js        # Main application
├── package.json     # Dependencies
└── README.md        # This file
```

## Error Handling

The server handles various error scenarios:

- **Invalid URLs**: Returns 500 with descriptive message
- **Download failures**: Network errors, timeouts (5 min timeout per video)
- **FFmpeg errors**: Codec issues, incompatible formats
- **Missing request data**: Returns 400 for invalid request body
- **Concurrent safety**: Each request gets unique ID and isolated files

## Automatic Cleanup

- **Immediate cleanup**: Source videos deleted after successful merge
- **Scheduled cleanup**: Runs every hour via cron
- **Retention period**: 24 hours for all files
- **Directories cleaned**: `downloads/`, `outputs/`, `temp/`

## FFmpeg Details

The server uses FFmpeg's **concat demuxer** for merging:

- Method: `-f concat -safe 0`
- Codec: `-c copy` (no re-encoding for speed)
- Optimization: `-movflags +faststart` (web-optimized MP4)
- Input: Text file listing video paths

This approach is fast and maintains video quality since it doesn't re-encode.

## Testing

### Test with Sample Videos

```bash
# Using httpie (install: brew install httpie)
http POST localhost:3000/merge-videos \
  videos:='[
    "https://sample-videos.com/video1.mp4",
    "https://sample-videos.com/video2.mp4"
  ]' > merged.mp4

# Using curl
curl -X POST http://localhost:3000/merge-videos \
  -H "Content-Type: application/json" \
  -d '{"videos":["url1","url2"]}' \
  --output merged.mp4
```

## Troubleshooting

### FFmpeg not found

**Error:** `Cannot find ffmpeg`

**Solution:** Install FFmpeg and ensure it's in your PATH:
```bash
ffmpeg -version
```

### Port already in use

**Error:** `EADDRINUSE: address already in use`

**Solution:** Change the port:
```bash
PORT=8080 npm start
```

### Download timeout

**Error:** `Failed to download video: timeout of 300000ms exceeded`

**Solution:** Videos must download within 5 minutes. For larger files, increase timeout in `server.js`:
```javascript
timeout: 600000, // 10 minutes
```

### Incompatible video formats

**Error:** `FFmpeg error: Impossible to open...`

**Solution:** Videos must be compatible for concat. Use same codec/container. The server uses `-c copy` which requires matching formats. For mismatched formats, change to re-encode:
```javascript
.outputOptions([
  '-c:v libx264',  // Re-encode video
  '-c:a aac',      // Re-encode audio
  '-movflags +faststart'
])
```

## Production Considerations

For production deployment:

1. **Add authentication**: Protect the `/merge-videos` endpoint
2. **Rate limiting**: Prevent abuse with express-rate-limit
3. **Storage limits**: Monitor disk space usage
4. **Queue system**: Use Redis/Bull for job queue instead of concurrent processing
5. **CDN delivery**: Store merged videos in S3/CloudFront instead of local filesystem
6. **Monitoring**: Add logging (Winston) and monitoring (Prometheus)
7. **Process manager**: Use PM2 for production process management

## Deployment Troubleshooting

### Railway Issues

**Problem:** Build fails with "FFmpeg not found"
**Solution:** Railway uses the Dockerfile automatically. Ensure `railway.json` is committed to your repo.

**Problem:** Health check fails
**Solution:** Check logs in Railway dashboard. The `/health` endpoint should respond within 10 seconds.

**Problem:** Port binding error
**Solution:** Railway automatically sets the `PORT` environment variable. The server reads it from `process.env.PORT`.

### Render Issues

**Problem:** "Application failed to respond"
**Solution:** Render expects your app to listen on `0.0.0.0` and the port from `process.env.PORT` (default 10000).

**Problem:** Slow first request (cold start)
**Solution:** Free tier apps sleep after 15 minutes of inactivity. First request wakes it up (takes ~30 seconds).

**Problem:** Build fails
**Solution:** Ensure `render.yaml` is in the root directory and Dockerfile is valid.

### Fly.io Issues

**Problem:** "Health check failing"
**Solution:** Verify your app responds on the internal port (8080 by default in fly.toml).

**Problem:** Out of memory errors
**Solution:** Increase VM memory in fly.toml: `memory = "512mb"` or upgrade plan.

**Problem:** "Cannot find ffmpeg"
**Solution:** Ensure Docker build completed successfully. Check logs: `fly logs`

### General Docker Issues

**Problem:** Permission denied errors
**Solution:** The Dockerfile runs as non-root user. Directories are created with proper permissions.

**Problem:** Large image size
**Solution:** Using `node:18-alpine` keeps image size minimal (~150MB with FFmpeg).

**Problem:** FFmpeg not working
**Solution:** Verify FFmpeg is installed: Build locally and run `docker run -it <image> ffmpeg -version`

### Testing Locally with Docker

Before deploying, test the Docker image locally:

```bash
# Build the image
docker build -t video-merge-server .

# Run container
docker run -p 3000:3000 video-merge-server

# Test health check
curl http://localhost:3000/health

# Test FFmpeg is installed
docker exec -it <container_id> ffmpeg -version
```

## License

MIT

## Support

For issues or questions, please check:
- FFmpeg documentation: https://ffmpeg.org/documentation.html
- Fluent-ffmpeg: https://github.com/fluent-ffmpeg/node-fluent-ffmpeg
