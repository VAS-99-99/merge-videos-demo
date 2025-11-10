# Deployment Guide - Video Merge Server

This guide provides detailed instructions for deploying the Video Merge Server to various cloud platforms with zero local setup required.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Railway.app (Recommended)](#railwayapp-recommended)
- [Render.com](#rendercom)
- [Fly.io](#flyio)
- [Environment Variables](#environment-variables)
- [Post-Deployment Verification](#post-deployment-verification)
- [Monitoring & Logs](#monitoring--logs)
- [Scaling](#scaling)

## Prerequisites

- GitHub account (for Railway and Render)
- Your code pushed to a GitHub repository
- No local setup required - everything is handled by the platform

## Railway.app (Recommended)

Railway is the easiest option with the best free tier and zero configuration.

### Quick Deploy

1. **Push your code to GitHub** (if not already done)

2. **Go to Railway**: https://railway.app

3. **Create New Project**:
   - Click "New Project"
   - Choose "Deploy from GitHub repo"
   - Select your `merge-videos` repository
   - Railway will automatically detect the Dockerfile and `railway.json`

4. **Deploy**:
   - Click "Deploy"
   - Railway automatically:
     - Builds the Docker image
     - Installs FFmpeg
     - Sets up health checks
     - Assigns a public URL

5. **Get Your URL**:
   - Go to Settings → Domains
   - Copy your Railway URL (e.g., `https://video-merge-server-production-abc123.up.railway.app`)

### Configuration

Railway automatically reads `railway.json`:

```json
{
  "build": {
    "builder": "DOCKERFILE"
  },
  "deploy": {
    "healthcheckPath": "/health",
    "healthcheckTimeout": 10
  }
}
```

### Railway Advantages

- **Free Tier**: $5 credit monthly (500 hours of runtime)
- **Automatic HTTPS**: SSL certificates included
- **Zero Config**: Detects Dockerfile automatically
- **Fast Builds**: Cached Docker layers
- **Easy Monitoring**: Built-in logs and metrics
- **Rollback**: One-click rollback to previous deployments

### Railway CLI (Optional)

```bash
# Install Railway CLI
npm i -g @railway/cli

# Login
railway login

# Link to project
railway link

# Deploy
railway up

# View logs
railway logs
```

## Render.com

Render is a great alternative with a generous free tier.

### Quick Deploy

1. **Push your code to GitHub**

2. **Go to Render**: https://render.com

3. **Create Web Service**:
   - Click "New +" → "Web Service"
   - Connect your GitHub account
   - Select the `merge-videos` repository

4. **Configure**:
   - **Name**: video-merge-server
   - **Region**: Choose closest to your users
   - **Branch**: main
   - **Runtime**: Docker
   - **Dockerfile Path**: ./Dockerfile
   - Render will detect `render.yaml` automatically

5. **Deploy**:
   - Click "Create Web Service"
   - Render builds and deploys automatically
   - Get your URL: `https://video-merge-server.onrender.com`

### Configuration

Render automatically reads `render.yaml`:

```yaml
services:
  - type: web
    name: video-merge-server
    runtime: docker
    healthCheckPath: /health
    envVars:
      - key: PORT
        value: 10000
```

### Render Advantages

- **Free Tier**: 750 hours/month
- **Auto-deploy**: Deploys on every git push
- **SSL**: Free HTTPS certificates
- **Easy Scaling**: Upgrade to paid plans for more resources
- **Preview Environments**: Automatic preview deploys for PRs

### Important Notes

- Free tier apps spin down after 15 minutes of inactivity
- First request after sleep takes ~30 seconds (cold start)
- Upgrade to paid plan ($7/month) to keep always active

## Fly.io

Fly.io offers more control and is great for production workloads.

### Quick Deploy

1. **Install Fly CLI**:
   ```bash
   curl -L https://fly.io/install.sh | sh
   ```

2. **Login**:
   ```bash
   fly auth login
   ```

3. **Deploy**:
   ```bash
   cd merge-videos
   fly launch --config fly.toml
   ```

4. **Follow Prompts**:
   - Choose app name (or use default)
   - Select region (choose closest to users)
   - Confirm configuration

5. **Get URL**:
   ```bash
   fly apps open
   ```
   Or view status: `fly status`

### Configuration

Fly.io uses `fly.toml`:

```toml
app = "video-merge-server"
primary_region = "sjc"

[build]
  dockerfile = "Dockerfile"

[env]
  PORT = "8080"

[http_service]
  internal_port = 8080
  force_https = true
  auto_stop_machines = true

[[vm]]
  memory = "1gb"
  cpu_kind = "shared"
  cpus = 1
```

### Fly.io Advantages

- **Free Tier**: 3 shared-cpu VMs, 3GB storage
- **Global Deployment**: Deploy to multiple regions
- **Auto-stop**: Machines stop when idle (saves resources)
- **Fast Startup**: Machines start in <1 second
- **Powerful CLI**: Full control via command line

### Useful Fly Commands

```bash
# Deploy changes
fly deploy

# View logs
fly logs

# SSH into machine
fly ssh console

# Scale memory
fly scale memory 512

# Scale regions
fly regions add lax
fly regions add iad

# View status
fly status

# Restart
fly apps restart video-merge-server
```

## Environment Variables

All platforms support environment variables. The server uses:

### PORT

The server automatically uses `process.env.PORT` or defaults to 3000.

- **Railway**: Automatically set
- **Render**: Set to 10000 by default (in render.yaml)
- **Fly.io**: Set to 8080 (in fly.toml)

### Custom Variables (Optional)

If you want to add custom configuration:

**Railway**:
- Go to project → Variables
- Add key-value pairs

**Render**:
- Add to `render.yaml` or dashboard
- Environment Variables section

**Fly.io**:
- Add to `fly.toml` under `[env]`
- Or use: `fly secrets set KEY=value`

## Post-Deployment Verification

After deployment, verify everything works:

### 1. Health Check

```bash
curl https://YOUR_APP_URL/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2025-01-10T12:00:00.000Z",
  "uptime": 123.45
}
```

### 2. Service Info

```bash
curl https://YOUR_APP_URL/
```

Expected response:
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

### 3. Test Video Merge

```bash
curl -X POST https://YOUR_APP_URL/merge-videos \
  -H "Content-Type: application/json" \
  -d '{
    "videos": [
      "https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4",
      "https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4"
    ]
  }' \
  --output test_merged.mp4
```

If successful, you'll have a `test_merged.mp4` file.

### 4. Verify FFmpeg

Check platform logs to confirm FFmpeg is installed:

**Railway**: Check deployment logs for "FFmpeg version"
**Render**: Check build logs
**Fly.io**: Run `fly ssh console` then `ffmpeg -version`

## Monitoring & Logs

### Railway

- **Logs**: Project → Deployments → Click deployment → Logs
- **Metrics**: Project → Metrics (CPU, Memory, Network)
- **Observability**: Built-in monitoring

### Render

- **Logs**: Dashboard → Your Service → Logs
- **Metrics**: Dashboard → Your Service → Metrics
- **Events**: Track deploys, crashes, restarts

### Fly.io

```bash
# Tail logs
fly logs

# Specific instance
fly logs -i <instance-id>

# Metrics
fly dashboard metrics
```

## Scaling

### Railway

- **Vertical Scaling**: Upgrade plan for more resources
- **Horizontal Scaling**: Add replicas (paid plans)
- **Auto-scaling**: Not available (use Render or Fly.io)

### Render

- **Vertical Scaling**:
  - Starter: 0.5 CPU, 512 MB RAM
  - Standard: 1 CPU, 2 GB RAM
  - Pro: 2 CPU, 4 GB RAM
- **Horizontal Scaling**: Add instances (Pro plan)
- **Auto-scaling**: Available on Pro+ plans

### Fly.io

```bash
# Scale to 2 instances
fly scale count 2

# Scale to multiple regions
fly regions add lax
fly scale count 2

# Increase memory
fly scale memory 2048

# Auto-scaling (paid plans)
fly autoscale set min=1 max=5
```

## Cost Comparison

### Free Tiers

| Platform | Free Tier | Best For |
|----------|-----------|----------|
| Railway | $5 credit/month (~500 hours) | Development, prototypes |
| Render | 750 hours/month | Side projects, demos |
| Fly.io | 3 VMs, 3GB storage | Production (with auto-stop) |

### Paid Plans

| Platform | Starting Price | Includes |
|----------|----------------|----------|
| Railway | $5/month usage-based | Unlimited hours, better support |
| Render | $7/month | Always-on, 512MB RAM |
| Fly.io | ~$2/month | 256MB RAM VM |

## Troubleshooting

See [README.md Deployment Troubleshooting](README.md#deployment-troubleshooting) section for common issues and solutions.

## Best Practices

1. **Use Environment Variables**: Never hardcode secrets
2. **Monitor Logs**: Check logs regularly for errors
3. **Health Checks**: Keep `/health` endpoint fast (<1s response)
4. **Cleanup**: The cron job cleans old files every hour
5. **Rate Limiting**: Add rate limiting for production (express-rate-limit)
6. **Authentication**: Add API keys for production use
7. **Disk Space**: Monitor disk usage (cleared every 24h automatically)

## Next Steps

After successful deployment:

1. **Add Rate Limiting**: Protect against abuse
2. **Implement Authentication**: API keys or JWT tokens
3. **Add Monitoring**: Sentry, LogRocket, or similar
4. **Setup Alerts**: Get notified of errors/downtime
5. **Add Analytics**: Track usage patterns
6. **Configure CDN**: Use Cloudflare for caching
7. **Backup Strategy**: If storing videos longer than 24h

## Support Resources

- **Railway**: https://railway.app/help
- **Render**: https://render.com/docs
- **Fly.io**: https://fly.io/docs

## Questions?

For issues or questions about deployment:
1. Check platform documentation
2. Review logs for error messages
3. Verify FFmpeg is installed: Check build logs
4. Test locally with Docker first
5. Open an issue in your repository
