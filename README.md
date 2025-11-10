# Video Merge Server

A production-ready Node.js + Express server application that merges multiple videos using FFmpeg. Upload video URLs via webhook, get a merged MP4 video in response.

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

## License

MIT

## Support

For issues or questions, please check:
- FFmpeg documentation: https://ffmpeg.org/documentation.html
- Fluent-ffmpeg: https://github.com/fluent-ffmpeg/node-fluent-ffmpeg
