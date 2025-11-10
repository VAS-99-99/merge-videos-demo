# Quick Start - Deploy in 5 Minutes

Get your video merge server running in the cloud with **zero local setup required**.

## Choose Your Path

### Path A: Cloud Deploy (Recommended - No Local Setup)

Perfect if you want to deploy immediately without installing anything locally.

#### Step 1: Push to GitHub (1 minute)

```bash
# If not already a git repo
git init
git add .
git commit -m "Initial commit"

# Create repo on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/merge-videos.git
git push -u origin main
```

#### Step 2: Deploy to Railway (2 minutes)

1. Go to https://railway.app
2. Click **"New Project"**
3. Choose **"Deploy from GitHub repo"**
4. Select your repository
5. Click **"Deploy"**
6. Wait for build to complete (2-3 minutes)

#### Step 3: Get Your URL (30 seconds)

1. Go to **Settings → Domains**
2. Copy your URL (like `https://video-merge-server-production-xyz.up.railway.app`)

#### Step 4: Test It (1 minute)

Replace `YOUR_URL` with the URL from step 3:

```bash
# Test health check
curl https://YOUR_URL/health

# Should return: {"status":"healthy", ...}
```

Test video merge:

```bash
curl -X POST https://YOUR_URL/merge-videos \
  -H "Content-Type: application/json" \
  -d '{
    "videos": [
      "https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4",
      "https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4"
    ]
  }' \
  --output merged.mp4
```

### Path B: Local Development

If you want to run locally for development.

#### Prerequisites

```bash
# Check Node.js (should be v14+)
node --version

# Check FFmpeg (REQUIRED - install if missing)
ffmpeg -version
```

#### Install FFmpeg

**macOS:**
```bash
brew install ffmpeg
```

**Ubuntu/Debian:**
```bash
sudo apt update && sudo apt install ffmpeg
```

**Windows (Chocolatey):**
```bash
choco install ffmpeg
```

#### Start the Server

```bash
npm install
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

#### Test Locally

```bash
# Health check
curl http://localhost:3000/health

# Merge videos
curl -X POST http://localhost:3000/merge-videos \
  -H "Content-Type: application/json" \
  -d '{
    "videos": [
      "https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4",
      "https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4"
    ]
  }' \
  --output merged.mp4
```

## What Just Happened?

**Cloud Deploy:**
1. Railway detected the `Dockerfile`
2. Built a Docker image with FFmpeg pre-installed
3. Deployed to a cloud VM
4. Assigned a public HTTPS URL
5. Started automatic health monitoring

**Local:**
1. Server started on port 3000
2. Created directories for downloads/outputs/temp
3. Scheduled hourly cleanup job
4. Ready to accept requests

## API Quick Reference

### Merge Videos
```bash
POST /merge-videos
Content-Type: application/json

{
  "videos": ["url1", "url2", ...]
}
```

### Health Check
```bash
GET /health
```

### Service Info
```bash
GET /
```

## Next Steps

**For Cloud Deployment:**
- [Full Deployment Guide](DEPLOYMENT.md) - Detailed guides for Railway, Render, Fly.io
- Add custom domain in platform settings
- Enable authentication for production
- Monitor usage in platform dashboard

**For Local Development:**
- [Full README](README.md) - Complete documentation
- Add rate limiting (express-rate-limit)
- Implement authentication
- Set up PM2 for production

## Free Tier Limits

- **Railway**: $5 credit/month (~500 hours runtime)
- **Render**: 750 hours/month (apps sleep after 15 min idle)
- **Fly.io**: 3 shared VMs with 3GB storage

Perfect for development, testing, and small production workloads.

## Troubleshooting

### Cloud Deploy Issues

**Build fails:**
- Ensure `Dockerfile`, `railway.json`, or `render.yaml` are committed
- Check platform logs for error messages

**Health check fails:**
- Wait 30 seconds for server to start
- Check logs for errors

**Can't access URL:**
- Verify URL is correct (check platform dashboard)
- Ensure HTTPS (not HTTP)

### Local Issues

**"FFmpeg not found":**
```bash
# Verify FFmpeg is installed
ffmpeg -version

# If not found, install it (see above)
```

**"Port 3000 already in use":**
```bash
PORT=8080 npm start
```

**"Failed to download video":**
- Verify URL is accessible
- Check internet connection
- Ensure URL is direct video file

## Need Help?

- [Deployment Guide](DEPLOYMENT.md) - Detailed platform guides
- [README](README.md) - Full documentation
- [Railway Docs](https://docs.railway.app)
- [Render Docs](https://render.com/docs)
- [Fly.io Docs](https://fly.io/docs)
