import { MAX_VIDEO_BYTES, videoEmbedUrl } from '@repo/contracts';

export const VIDEO_ACCEPT = ['video/mp4', 'video/webm', 'video/quicktime'];
const VIDEO_EXT = /\.(mp4|m4v|mov|webm)$/i;

/** Why a file cannot be uploaded as a product video, or null when it can. */
export function videoFileError(file: File): string | null {
  if (!(VIDEO_ACCEPT.includes(file.type) || (file.type === '' && VIDEO_EXT.test(file.name)))) {
    return `${file.name} is not a supported video. Use MP4, MOV or WebM.`;
  }
  if (file.size > MAX_VIDEO_BYTES) return `${file.name} is larger than 100 MB.`;
  return null;
}

/** Thumbnail of a YouTube link (null for Vimeo and anything else). */
export function externalThumb(url: string): string | null {
  const video = videoEmbedUrl(url);
  return video?.provider === 'youtube' ? `https://i.ytimg.com/vi/${video.id}/mqdefault.jpg` : null;
}

/**
 * Grabs a frame (about one second in, or the middle of short clips) as a JPEG poster, in the
 * browser: no server-side video tools needed. Resolves null when the browser cannot decode it.
 */
export function captureVideoPoster(file: File): Promise<Blob | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    let settled = false;
    const done = (blob: Blob | null) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      video.removeAttribute('src');
      video.load();
      resolve(blob);
    };
    const timer = window.setTimeout(() => done(null), 15000);
    video.preload = 'auto';
    video.muted = true;
    video.playsInline = true;
    video.onerror = () => {
      window.clearTimeout(timer);
      done(null);
    };
    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      video.currentTime = Math.min(1, duration / 2);
    };
    video.onseeked = () => {
      window.clearTimeout(timer);
      const width = video.videoWidth;
      const height = video.videoHeight;
      if (!width || !height) return done(null);
      const scale = Math.min(1, 1920 / Math.max(width, height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return done(null);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => done(blob), 'image/jpeg', 0.86);
    };
    video.src = url;
  });
}
