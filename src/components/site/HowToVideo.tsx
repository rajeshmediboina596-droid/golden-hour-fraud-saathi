import { useState } from 'react';
import { VIDEO_CAPTIONS, VIDEO_POSTER, VIDEO_SRC, YOUTUBE_URL, youtubeId } from '../../lib/video';
import { ExternalIcon, PlayIcon } from '../Icons';

/**
 * The how-to video. With a YouTube link set (src/lib/video.ts) it shows a poster with a play button and
 * loads the YouTube player only after a press (no third-party requests or cost before that); otherwise it
 * plays the copy the site serves, with captions.
 */
export function HowToVideo({ title = 'How to use Saathi' }: { title?: string }) {
  const id = youtubeId(YOUTUBE_URL);
  const [playing, setPlaying] = useState(false);
  const frame = 'aspect-video w-full overflow-hidden rounded-3xl border border-white/10 bg-black shadow-2xl';

  if (!id) {
    return (
      <video className={frame} src={VIDEO_SRC} poster={VIDEO_POSTER} controls preload="none" playsInline data-testid="demo-video">
        <track kind="captions" src={VIDEO_CAPTIONS} srcLang="en" label="English" default />
        <a href={VIDEO_SRC}>Download the video</a>
      </video>
    );
  }

  return (
    <div data-testid="youtube-video">
      {playing ? (
        <iframe
          className={frame}
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&cc_load_policy=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className={`${frame} group relative block focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-400`}
          aria-label={`Play: ${title}`}
          data-testid="youtube-play"
        >
          <img src={VIDEO_POSTER} alt="" className="h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-100" loading="lazy" />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-danger-600 text-white shadow-2xl transition-transform group-hover:scale-105">
              <PlayIcon size={34} />
            </span>
          </span>
        </button>
      )}
      <a
        href={`https://www.youtube.com/watch?v=${id}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        data-testid="youtube-link"
      >
        Watch on YouTube <ExternalIcon size={15} />
      </a>
    </div>
  );
}
