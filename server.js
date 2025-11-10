const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const axios = require('axios');
const ffmpeg = require('fluent-ffmpeg');
const cron = require('node-cron');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Directory paths
const DOWNLOADS_DIR = path.join(__dirname, 'downloads');
const OUTPUTS_DIR = path.join(__dirname, 'outputs');
const TEMP_DIR = path.join(__dirname, 'temp');

// Ensure directories exist
async function initializeDirectories() {
  try {
    await fs.mkdir(DOWNLOADS_DIR, { recursive: true });
    await fs.mkdir(OUTPUTS_DIR, { recursive: true });
    await fs.mkdir(TEMP_DIR, { recursive: true });
    console.log('✓ Directories initialized');
  } catch (error) {
    console.error('Error creating directories:', error);
    process.exit(1);
  }
}

// Download video from URL
async function downloadVideo(url, filepath) {
  try {
    const response = await axios({
      method: 'GET',
      url: url,
      responseType: 'stream',
      timeout: 300000, // 5 minutes timeout
      maxRedirects: 5
    });

    const writer = require('fs').createWriteStream(filepath);
    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
      writer.on('finish', () => resolve(filepath));
      writer.on('error', reject);
      response.data.on('error', reject);
    });
  } catch (error) {
    throw new Error(`Failed to download video from ${url}: ${error.message}`);
  }
}

// Create concat file for FFmpeg
async function createConcatFile(videoFiles, concatFilePath) {
  const content = videoFiles
    .map(file => `file '${file.replace(/'/g, "'\\''")}'`)
    .join('\n');

  await fs.writeFile(concatFilePath, content, 'utf8');
  return concatFilePath;
}

// Merge videos using FFmpeg
async function mergeVideos(videoFiles, outputPath) {
  return new Promise((resolve, reject) => {
    const concatFilePath = path.join(TEMP_DIR, `${uuidv4()}.txt`);

    createConcatFile(videoFiles, concatFilePath)
      .then(() => {
        ffmpeg()
          .input(concatFilePath)
          .inputOptions(['-f concat', '-safe 0'])
          .outputOptions([
            '-c copy',
            '-movflags +faststart'
          ])
          .output(outputPath)
          .on('start', (commandLine) => {
            console.log('FFmpeg command:', commandLine);
          })
          .on('progress', (progress) => {
            console.log(`Processing: ${progress.percent}% done`);
          })
          .on('end', async () => {
            // Clean up concat file
            try {
              await fs.unlink(concatFilePath);
            } catch (err) {
              console.error('Error deleting concat file:', err);
            }
            resolve(outputPath);
          })
          .on('error', async (err) => {
            // Clean up concat file on error
            try {
              await fs.unlink(concatFilePath);
            } catch (unlinkErr) {
              console.error('Error deleting concat file:', unlinkErr);
            }
            reject(new Error(`FFmpeg error: ${err.message}`));
          })
          .run();
      })
      .catch(reject);
  });
}

// Clean up old files (older than 24 hours)
async function cleanupOldFiles() {
  const now = Date.now();
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

  const directories = [DOWNLOADS_DIR, OUTPUTS_DIR, TEMP_DIR];

  for (const dir of directories) {
    try {
      const files = await fs.readdir(dir);

      for (const file of files) {
        const filePath = path.join(dir, file);
        const stats = await fs.stat(filePath);

        if (now - stats.mtimeMs > maxAge) {
          await fs.unlink(filePath);
          console.log(`Deleted old file: ${filePath}`);
        }
      }
    } catch (error) {
      console.error(`Error cleaning up ${dir}:`, error);
    }
  }
}

// Schedule cleanup task (runs every hour)
cron.schedule('0 * * * *', () => {
  console.log('Running scheduled cleanup...');
  cleanupOldFiles();
});

// POST /merge-videos endpoint
app.post('/merge-videos', async (req, res) => {
  const requestId = uuidv4();
  const downloadedFiles = [];

  try {
    // Validate request body
    const { videos } = req.body;

    if (!videos || !Array.isArray(videos) || videos.length === 0) {
      return res.status(400).json({
        error: 'Invalid request',
        message: 'Request body must contain a "videos" array with at least one URL'
      });
    }

    if (videos.length === 1) {
      return res.status(400).json({
        error: 'Invalid request',
        message: 'At least 2 videos are required for merging'
      });
    }

    console.log(`[${requestId}] Starting merge request for ${videos.length} videos`);

    // Download all videos
    console.log(`[${requestId}] Downloading videos...`);
    for (let i = 0; i < videos.length; i++) {
      const url = videos[i];
      const extension = path.extname(new URL(url).pathname) || '.mp4';
      const filename = `${requestId}_${i}${extension}`;
      const filepath = path.join(DOWNLOADS_DIR, filename);

      try {
        await downloadVideo(url, filepath);
        downloadedFiles.push(filepath);
        console.log(`[${requestId}] Downloaded video ${i + 1}/${videos.length}`);
      } catch (error) {
        throw new Error(`Failed to download video ${i + 1}: ${error.message}`);
      }
    }

    // Merge videos
    console.log(`[${requestId}] Merging videos...`);
    const outputFilename = `${requestId}_merged.mp4`;
    const outputPath = path.join(OUTPUTS_DIR, outputFilename);

    await mergeVideos(downloadedFiles, outputPath);
    console.log(`[${requestId}] Videos merged successfully`);

    // Stream the merged video back to client
    const stat = await fs.stat(outputPath);

    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Length', stat.size);
    res.setHeader('Content-Disposition', `attachment; filename="merged_${requestId}.mp4"`);

    const readStream = require('fs').createReadStream(outputPath);
    readStream.pipe(res);

    readStream.on('end', () => {
      console.log(`[${requestId}] Video sent successfully`);

      // Clean up downloaded files immediately after sending
      downloadedFiles.forEach(async (file) => {
        try {
          await fs.unlink(file);
        } catch (err) {
          console.error(`Error deleting ${file}:`, err);
        }
      });
    });

    readStream.on('error', (error) => {
      console.error(`[${requestId}] Stream error:`, error);
      if (!res.headersSent) {
        res.status(500).json({
          error: 'Stream error',
          message: error.message
        });
      }
    });

  } catch (error) {
    console.error(`[${requestId}] Error:`, error);

    // Clean up downloaded files on error
    for (const file of downloadedFiles) {
      try {
        await fs.unlink(file);
      } catch (err) {
        console.error(`Error deleting ${file}:`, err);
      }
    }

    if (!res.headersSent) {
      res.status(500).json({
        error: 'Video merge failed',
        message: error.message
      });
    }
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    service: 'Video Merge Server',
    version: '1.0.0',
    endpoints: {
      merge: 'POST /merge-videos',
      health: 'GET /health'
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message
  });
});

// Start server
async function startServer() {
  await initializeDirectories();

  app.listen(PORT, () => {
    console.log(`\n🚀 Video Merge Server running on port ${PORT}`);
    console.log(`📁 Downloads: ${DOWNLOADS_DIR}`);
    console.log(`📁 Outputs: ${OUTPUTS_DIR}`);
    console.log(`📁 Temp: ${TEMP_DIR}`);
    console.log(`🧹 Cleanup scheduled every hour\n`);
  });
}

startServer().catch(error => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
