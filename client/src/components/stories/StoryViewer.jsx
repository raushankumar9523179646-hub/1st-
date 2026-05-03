import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { buildMediaUrl } from '../../utils/helpers.js';

const STORY_DURATION_MS = 5000;

export default function StoryViewer({ stories, activeIndex, onClose, onStep }) {
  // Clamp the incoming index so an out-of-range value never crashes the render
  const safeIndex = useMemo(() => {
    if (!Array.isArray(stories) || stories.length === 0) return -1;
    return Math.min(Math.max(activeIndex ?? 0, 0), stories.length - 1);
  }, [activeIndex, stories]);

  const story = safeIndex >= 0 ? stories[safeIndex] : null;

  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isImageLoaded, setIsImageLoaded] = useState(false);

  const rafRef = useRef(null);
  const startTsRef = useRef(0);
  const pausedAtRef = useRef(0);

  const handleNext = useCallback(() => {
    if (!stories) return;
    if (safeIndex >= stories.length - 1) {
      onClose();
    } else {
      onStep(1);
    }
  }, [safeIndex, stories, onStep, onClose]);

  const handlePrev = useCallback(() => {
    if (safeIndex <= 0) return;
    onStep(-1);
  }, [safeIndex, onStep]);

  // Reset timer state every time the active story changes
  useEffect(() => {
    setProgress(0);
    setIsImageLoaded(false);
    startTsRef.current = performance.now();
    pausedAtRef.current = 0;
  }, [safeIndex]);

  // rAF-driven progress loop — starts only after the media has loaded so
  // progress reflects what the viewer is actually seeing, not network lag.
  useEffect(() => {
    if (!story || !isImageLoaded) return undefined;

    let cancelled = false;

    const tick = (now) => {
      if (cancelled) return;

      if (isPaused) {
        if (!pausedAtRef.current) pausedAtRef.current = now;
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      // Compensate for time spent paused so the remaining duration is correct.
      if (pausedAtRef.current) {
        startTsRef.current += now - pausedAtRef.current;
        pausedAtRef.current = 0;
      }

      const elapsed = now - startTsRef.current;
      const pct = Math.min(1, elapsed / STORY_DURATION_MS);
      setProgress(pct);

      if (pct >= 1) {
        handleNext();
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [story, isImageLoaded, isPaused, handleNext]);

  // Keyboard + escape support
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handlePrev();
      } else if (event.key === 'Escape') {
        onClose();
      } else if (event.key === ' ') {
        event.preventDefault();
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleNext, handlePrev, onClose]);

  // Long-press to pause, release to resume (mobile / trackpad friendly)
  const holdHandlers = {
    onPointerDown: () => setIsPaused(true),
    onPointerUp: () => setIsPaused(false),
    onPointerLeave: () => setIsPaused(false),
    onPointerCancel: () => setIsPaused(false),
  };

  if (!story) return null;

  return (
    <div className="story-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="story-modal glass-panel"
        role="dialog"
        aria-modal="true"
        aria-label={`Story by ${story.authorId?.name || 'user'}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="story-progress" aria-hidden>
          {stories.map((s, idx) => {
            const state = idx < safeIndex ? 'complete' : idx === safeIndex ? 'active' : 'pending';
            const scaleX = state === 'complete' ? 1 : state === 'active' ? progress : 0;
            return (
              <div key={s._id || idx} className="story-progress-segment">
                <div
                  className={`story-progress-fill ${state === 'complete' ? 'is-complete' : ''} ${state === 'active' ? 'is-active' : ''}`}
                  style={{ transform: `scaleX(${scaleX})` }}
                />
              </div>
            );
          })}
        </div>

        <div className="story-modal-toolbar">
          <div style={{ minWidth: 0 }}>
            <strong>{story.authorId?.name || 'Story'}</strong>
            <div className="muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {story.caption || 'Shared a quick update'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.25rem' }}>
            <button
              type="button"
              className="story-modal-close"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Resume' : 'Pause'}
            >
              {isPaused ? <Play size={16} /> : <Pause size={16} />}
            </button>
            <button type="button" className="story-modal-close" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="story-modal-stage">
          <button
            type="button"
            className="story-nav"
            onClick={handlePrev}
            disabled={safeIndex === 0}
            aria-label="Previous story"
          >
            <ChevronLeft />
          </button>
          <div className="story-media-wrap" {...holdHandlers}>
            <img
              src={buildMediaUrl(story.mediaUrl)}
              alt={story.caption || 'Story media'}
              className="story-media"
              onLoad={() => setIsImageLoaded(true)}
              onError={() => setIsImageLoaded(true)}
              draggable={false}
            />
            {!isImageLoaded ? (
              <div className="story-media-loading" aria-hidden />
            ) : null}
          </div>
          <button
            type="button"
            className="story-nav"
            onClick={handleNext}
            aria-label={safeIndex >= stories.length - 1 ? 'Close' : 'Next story'}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
    </div>
  );
}
