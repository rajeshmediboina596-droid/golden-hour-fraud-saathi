/**
 * The "how to use Saathi" video.
 *
 * After uploading docs/video/saathi-how-to-use.mp4 (with saathi-how-to-use.srt as captions) to YouTube,
 * paste the video's link here. The /demo-video and /demo pages then show the YouTube player (loaded only
 * when someone presses play) with a link to YouTube; until then they play the copy served by the site.
 */
export const YOUTUBE_URL = '';

/** The self-hosted copy: 720p H.264 + AAC with the voice-over (made by scripts/media/howto-mux.mjs). */
export const VIDEO_SRC = '/saathi-how-to-use.mp4';
export const VIDEO_CAPTIONS = '/saathi-how-to-use.vtt';
export const VIDEO_POSTER = '/saathi-video-poster.png';

/** The 11-character id from any YouTube link form (watch?v=, youtu.be/, shorts/, embed/), or undefined. */
export function youtubeId(url: string = YOUTUBE_URL): string | undefined {
  if (!url) return undefined;
  const m = url.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
  return m?.[1];
}
