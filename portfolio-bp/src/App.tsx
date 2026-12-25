import { useEffect, useRef, useState } from 'react';

const VIDEO_URL = '/bg-video.mp4';

const CONTACT_EMAIL = 'nivedithanbp@gmail.com';
const GMAIL_COMPOSE_URL = `https://mail.google.com/mail/?view=cm&to=${encodeURIComponent(
  CONTACT_EMAIL
)}`;

const RIGHT_NAV_LINKS = ['about', 'work', 'contact'];

// Gaze timestamps in /bg-video.mp4 (4.042s, 24fps):
//   ~1.60s–1.80s: eyes looking left
//   ~1.95s–2.25s: blink (eyes closed — skipped so gaze never freezes shut)
//   ~2.35s–2.55s: eyes open, slightly left
//   ~2.75s–3.00s: eyes straight ahead (center)
//   ~3.40s–3.90s: eyes looking right
const LEFT_START = 1.6;
const LEFT_END = 1.8;
const CENTER_RIGHT_START = 2.35;
const CENTER_TIME = 2.85;
const RIGHT_END = 3.9;
const SEEK_EPSILON = 0.02;

function getTargetTimeFromX(normX: number, duration: number): number {
  const clamped = Math.min(1, Math.max(0, normX));
  if (duration < 4.0) {
    return clamped * duration;
  }

  let time: number;
  if (clamped <= 0.3) {
    // Left side of screen -> eyes looking left
    const t = clamped / 0.3;
    time = LEFT_START + t * (LEFT_END - LEFT_START);
  } else {
    // Center & right side -> eyes open, sweeping left-center -> center -> right
    const t = (clamped - 0.3) / 0.7;
    time = CENTER_RIGHT_START + t * (RIGHT_END - CENTER_RIGHT_START);
  }

  return Math.min(duration - 0.05, Math.max(0, time));
}

export default function App() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const targetTimeRef = useRef(CENTER_TIME);
  const isSeekingRef = useRef(false);
  const initializedRef = useRef(false);

  const [menuOpen, setMenuOpen] = useState(false);

  const seekTo = (video: HTMLVideoElement, nextTime: number) => {
    targetTimeRef.current = nextTime;

    // Recover if a previous seek was cancelled without firing `seeked`.
    if (isSeekingRef.current && !video.seeking) {
      isSeekingRef.current = false;
    }

    if (
      !isSeekingRef.current &&
      video.readyState >= 1 &&
      Math.abs(video.currentTime - nextTime) > SEEK_EPSILON
    ) {
      isSeekingRef.current = true;
      video.currentTime = nextTime;
    }
  };

  // Ensure background video stays strictly muted.
  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.muted = true;
      video.defaultMuted = true;
      video.volume = 0;
    }
  }, []);

  // Map horizontal cursor position directly to eye gaze in the video.
  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const video = videoRef.current;
      if (!video || !video.duration || Number.isNaN(video.duration)) {
        return;
      }

      const normX = event.clientX / window.innerWidth;
      const nextTime = getTargetTimeFromX(normX, video.duration);
      seekTo(video, nextTime);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, []);

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    video.volume = 0;

    if (!initializedRef.current) {
      initializedRef.current = true;
      const initial =
        video.duration >= 4.0 ? CENTER_TIME : video.duration * 0.5;
      seekTo(video, initial);
    }
  };

  const handleSeeked = () => {
    const video = videoRef.current;
    isSeekingRef.current = false;

    if (
      video &&
      Math.abs(video.currentTime - targetTimeRef.current) > SEEK_EPSILON
    ) {
      isSeekingRef.current = true;
      video.currentTime = targetTimeRef.current;
    }
  };

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#ededeb]">
      {/* Centered Video Stage (face/figure <= 3/4 viewport height, no zoom) */}
      <div className="fixed inset-0 z-0 flex items-center justify-center">
        <video
          ref={videoRef}
          src={VIDEO_URL}
          muted
          playsInline
          preload="auto"
          onLoadedMetadata={handleLoadedMetadata}
          onCanPlay={handleLoadedMetadata}
          onSeeked={handleSeeked}
          className="h-[68vh] w-auto max-w-[90vw] object-contain"
          style={{
            WebkitMaskImage:
              'radial-gradient(ellipse 80% 88% at 50% 50%, black 62%, transparent 100%)',
            maskImage:
              'radial-gradient(ellipse 80% 88% at 50% 50%, black 62%, transparent 100%)',
          }}
        />
      </div>

      {/* Navbar */}
      <header className="fixed top-0 left-0 right-0 z-10 flex w-full items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
        {/* Logo */}
        <a href="#" className="flex items-center gap-3 text-black">
          <span
            className="text-[21px] tracking-tight sm:text-[26px]"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            bp
          </span>
          <span
            className="select-none text-[25px] text-black sm:text-[30px]"
            style={{ letterSpacing: '-0.02em' }}
            aria-hidden="true"
          >
            ✳︎
          </span>
        </a>

        {/* Desktop Center Email Link */}
        <a
          href={GMAIL_COMPOSE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden text-[23px] text-black transition-opacity hover:opacity-60 md:inline-block"
        >
          {CONTACT_EMAIL}
        </a>

        {/* Desktop Right Navigation Links */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-6 text-[23px] text-black md:flex"
        >
          {RIGHT_NAV_LINKS.map((label) => (
            <a
              key={label}
              href={`#${label}`}
              className="transition-opacity hover:opacity-60"
            >
              {label}
            </a>
          ))}
        </nav>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          className="flex cursor-pointer flex-col gap-[5px] md:hidden"
        >
          <span
            className={`h-[2px] w-6 bg-black transition-transform duration-300 ${
              menuOpen ? 'translate-y-[7px] rotate-45' : ''
            }`}
          />
          <span
            className={`h-[2px] w-6 bg-black transition-opacity duration-300 ${
              menuOpen ? 'opacity-0' : 'opacity-100'
            }`}
          />
          <span
            className={`h-[2px] w-6 bg-black transition-transform duration-300 ${
              menuOpen ? '-translate-y-[7px] -rotate-45' : ''
            }`}
          />
        </button>
      </header>

      {/* Mobile Overlay */}
      <div
        className="fixed inset-0 z-[9] flex flex-col items-start justify-center gap-8 bg-white/95 px-8 backdrop-blur-sm transition-opacity duration-300 md:hidden"
        style={{
          opacity: menuOpen ? 1 : 0,
          pointerEvents: menuOpen ? 'auto' : 'none',
        }}
        aria-hidden={!menuOpen}
      >
        <a
          href={GMAIL_COMPOSE_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setMenuOpen(false)}
          className="break-all text-[24px] font-medium text-black transition-opacity hover:opacity-60"
        >
          {CONTACT_EMAIL}
        </a>
        {RIGHT_NAV_LINKS.map((label) => (
          <a
            key={label}
            href={`#${label}`}
            onClick={() => setMenuOpen(false)}
            className="text-[32px] font-medium text-black transition-opacity hover:opacity-60"
          >
            {label}
          </a>
        ))}
      </div>
    </div>
  );
}
