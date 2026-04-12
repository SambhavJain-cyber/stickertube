const ffmpeg = require('fluent-ffmpeg');
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');
const fs = require('fs');
const path = require('path');
const { promisify } = require('util');
const stream = require('stream');
const pipeline = promisify(stream.pipeline);

// Set ffmpeg path
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

/**
 * Converts a GIF buffer to an MP4 stream that loops effectively for WhatsApp
 * @param {Buffer} gifBuffer 
 * @param {string} tempId - Unique ID for temp files
 */
const convertGifToMp4 = async (gifBuffer, tempId) => {
  const tempIn = path.join(process.cwd(), `temp_in_${tempId}.gif`);
  const tempOut = path.join(process.cwd(), `temp_out_${tempId}.mp4`);

  try {
    // Write GIF to temp file because FFmpeg works better with files for some formats
    await fs.promises.writeFile(tempIn, gifBuffer);

    return new Promise((resolve, reject) => {
      ffmpeg(tempIn)
        .outputOptions([
          '-movflags faststart',
          '-pix_fmt yuv420p',
          '-vf scale=trunc(iw/2)*2:trunc(ih/2)*2' // Ensure even dimensions for H.264
        ])
        .toFormat('mp4')
        .on('end', () => {
          const mp4Buffer = fs.readFileSync(tempOut);
          // Cleanup
          fs.unlinkSync(tempIn);
          fs.unlinkSync(tempOut);
          resolve(mp4Buffer);
        })
        .on('error', (err) => {
          console.error('FFmpeg Error:', err);
          if (fs.existsSync(tempIn)) fs.unlinkSync(tempIn);
          if (fs.existsSync(tempOut)) fs.unlinkSync(tempOut);
          reject(err);
        })
        .save(tempOut);
    });
  } catch (err) {
    console.error('Conversion Preparation Error:', err);
    throw err;
  }
};

module.exports = { convertGifToMp4 };
