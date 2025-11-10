/**
 * Example usage of the Video Merge Server API
 *
 * This demonstrates how to call the merge-videos endpoint
 * from a Node.js client application.
 */

const axios = require('axios');
const fs = require('fs');

const SERVER_URL = 'http://localhost:3000';

/**
 * Merge videos from an array of URLs
 * @param {string[]} videoUrls - Array of video URLs to merge
 * @param {string} outputPath - Path where merged video will be saved
 */
async function mergeVideos(videoUrls, outputPath) {
  try {
    console.log(`Sending merge request for ${videoUrls.length} videos...`);

    const response = await axios({
      method: 'POST',
      url: `${SERVER_URL}/merge-videos`,
      data: {
        videos: videoUrls
      },
      responseType: 'stream',
      timeout: 600000, // 10 minutes
    });

    // Save the merged video
    const writer = fs.createWriteStream(outputPath);
    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
      writer.on('finish', () => {
        console.log(`✅ Merged video saved to: ${outputPath}`);
        resolve(outputPath);
      });
      writer.on('error', (error) => {
        console.error('❌ Error writing file:', error);
        reject(error);
      });
    });

  } catch (error) {
    if (error.response) {
      console.error('❌ Server error:', error.response.data);
    } else {
      console.error('❌ Request error:', error.message);
    }
    throw error;
  }
}

/**
 * Check server health
 */
async function checkHealth() {
  try {
    const response = await axios.get(`${SERVER_URL}/health`);
    console.log('✅ Server is healthy:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Server health check failed:', error.message);
    throw error;
  }
}

// Example usage
async function main() {
  try {
    // Check server health first
    await checkHealth();

    // Example video URLs (replace with actual URLs)
    const videoUrls = [
      'https://example.com/video1.mp4',
      'https://example.com/video2.mp4',
      'https://example.com/video3.mp4'
    ];

    // Merge videos
    await mergeVideos(videoUrls, './my-merged-video.mp4');

  } catch (error) {
    console.error('Failed:', error.message);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

module.exports = { mergeVideos, checkHealth };
