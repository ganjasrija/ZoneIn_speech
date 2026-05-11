const { YoutubeTranscript } = require('youtube-transcript');
const ytdl = require('ytdl-core');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegStatic = require('ffmpeg-static');
const fs = require('fs');
const path = require('path');
const { Groq } = require('groq-sdk');

ffmpeg.setFfmpegPath(ffmpegStatic);

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

/**
 * Get transcript from YouTube URL
 * 1. Try youtube-transcript (captions)
 * 2. Fallback to Whisper (audio transcription)
 */
const getTranscript = async (videoUrl, onProgress) => {
  try {
    if (onProgress) onProgress("Fetching transcript...");
    
    // Step 1: Try youtube-transcript
    try {
      const transcriptItems = await YoutubeTranscript.fetchTranscript(videoUrl);
      const transcript = transcriptItems.map(item => item.text).join(' ');
      return { transcript, method: 'captions' };
    } catch (error) {
      console.log("[Transcript] Captions unavailable, falling back to Whisper...");
    }

    // Step 2: Fallback to Whisper
    if (onProgress) onProgress("Using Whisper fallback...");
    
    const videoId = extractVideoId(videoUrl);
    const audioPath = path.join(__dirname, `../scratch/${videoId}.mp3`);
    
    // Ensure scratch directory exists
    if (!fs.existsSync(path.join(__dirname, '../scratch'))) {
      fs.mkdirSync(path.join(__dirname, '../scratch'));
    }

    // Download and convert to mp3
    await new Promise((resolve, reject) => {
      const stream = ytdl(videoUrl, {
        quality: 'lowestaudio',
        filter: 'audioonly'
      });

      ffmpeg(stream)
        .audioBitrate(128)
        .toFormat('mp3')
        .on('error', (err) => {
          console.error('[FFmpeg Error]', err);
          reject(err);
        })
        .on('end', () => {
          resolve();
        })
        .save(audioPath);
    });

    // Send to Groq Whisper (Translation to English)
    const translation = await groq.audio.translations.create({
      file: fs.createReadStream(audioPath),
      model: "whisper-large-v3",
      response_format: "verbose_json",
    });

    // Clean up
    fs.unlinkSync(audioPath);

    return { transcript: translation.text, method: 'whisper' };
  } catch (error) {
    console.error("[Transcript Service Error]", error);
    throw new Error("Failed to get transcript: " + error.message);
  }
};

const extractVideoId = (url) => {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
};

module.exports = { getTranscript, extractVideoId };
