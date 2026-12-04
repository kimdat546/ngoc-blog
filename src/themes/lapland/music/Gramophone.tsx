'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { TRACKS } from './tracks';
import './gramophone.css';

const KEY = 'lp-music';
type Saved = { on?: boolean; vol?: number; track?: number };

function load(): Saved {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') as Saved;
  } catch {
    return {};
  }
}
function save(p: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...load(), ...p }));
  } catch {}
}

/**
 * Painted gramophone music player (Christmas theme only). Never autoplays: the visitor has to
 * click. Remembers on/off, volume and track in localStorage (`lp-music`); if it was on last time
 * the label invites to continue. Tracks are public-domain USAF Band recordings, loaded on demand.
 */
export default function Gramophone() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [track, setTrack] = useState(0);
  const [vol, setVol] = useState(0.6);
  const [wasOn, setWasOn] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const s = load();
    if (typeof s.track === 'number' && TRACKS[s.track]) setTrack(s.track);
    if (typeof s.vol === 'number') setVol(Math.min(1, Math.max(0, s.vol)));
    setWasOn(!!s.on);
  }, []);

  const el = useCallback(() => {
    if (!audio.current) {
      const a = new Audio();
      a.preload = 'none';
      audio.current = a;
      (window as unknown as { __lpMusic?: HTMLAudioElement }).__lpMusic = a;
    }
    return audio.current;
  }, []);

  const start = useCallback(
    (i: number) => {
      const a = el();
      const src = TRACKS[i].src;
      if (!a.src.endsWith(src)) a.src = src;
      a.volume = vol;
      a.play().then(
        () => setPlaying(true),
        () => setPlaying(false),
      );
    },
    [el, vol],
  );

  // events: next track at the end, keep state in sync
  useEffect(() => {
    const a = el();
    const onEnd = () => setTrack((t) => (t + 1) % TRACKS.length);
    const onPause = () => setPlaying(false);
    const onPlay = () => setPlaying(true);
    a.addEventListener('ended', onEnd);
    a.addEventListener('pause', onPause);
    a.addEventListener('play', onPlay);
    return () => {
      a.removeEventListener('ended', onEnd);
      a.removeEventListener('pause', onPause);
      a.removeEventListener('play', onPlay);
    };
  }, [el]);

  // switching track while playing (or after `ended`) keeps playing
  const playingRef = useRef(false);
  playingRef.current = playing;
  const firstTrack = useRef(true);
  useEffect(() => {
    if (firstTrack.current) {
      firstTrack.current = false;
      return;
    }
    save({ track });
    const a = audio.current;
    if (a && (playingRef.current || a.ended)) start(track);
    else if (a) a.removeAttribute('src');
  }, [track, start]);

  useEffect(() => {
    if (audio.current) audio.current.volume = vol;
  }, [vol]);

  useEffect(() => () => audio.current?.pause(), []);

  const toggle = () => {
    if (playing) {
      audio.current?.pause();
      save({ on: false });
      setWasOn(false);
    } else {
      start(track);
      save({ on: true });
      setOpen(true);
    }
  };
  const step = (d: number) => setTrack((t) => (t + d + TRACKS.length) % TRACKS.length);

  return (
    <div className={`lp-gramo${playing ? ' is-playing' : ''}${open ? ' is-open' : ''}`} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(playing)}>
      <button type="button" className="lp-gramo-btn" onClick={toggle} aria-pressed={playing} aria-label={playing ? 'Tạm dừng nhạc Giáng sinh' : 'Phát nhạc Giáng sinh'} title={playing ? 'Tạm dừng' : 'Bấm để nghe nhạc Giáng sinh'}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="lp-gramo-body" src="/images/lapland/xmas-gramophone-200.webp" srcSet="/images/lapland/xmas-gramophone-200.webp 200w, /images/lapland/xmas-gramophone-320.webp 320w" sizes="120px" alt="" width={200} height={303} loading="lazy" decoding="async" />
        <span className="lp-gramo-plate" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="lp-gramo-record" src="/images/lapland/xmas-record-200.webp" alt="" width={200} height={200} loading="lazy" decoding="async" />
        </span>
        <span className="lp-gramo-notes" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={n} className={`lp-gramo-note n${n}`} src={`/images/lapland/xmas-note-${n}-64.webp`} alt="" width={64} height={64} loading="lazy" decoding="async" />
          ))}
        </span>
      </button>
      <div className="lp-gramo-label" role="group" aria-label="Nhạc Giáng sinh">
        <button type="button" className="lp-gramo-step" onClick={() => step(-1)} aria-label="Bài trước">‹</button>
        <span className="lp-gramo-title" aria-live="polite">
          {playing ? '♪ ' : wasOn ? 'Nghe tiếp: ' : ''}
          {TRACKS[track].title}
        </span>
        <button type="button" className="lp-gramo-step" onClick={() => step(1)} aria-label="Bài tiếp">›</button>
        <input className="lp-gramo-vol" type="range" min={0} max={1} step={0.05} value={vol} aria-label="Âm lượng" onChange={(e) => { const v = +e.target.value; setVol(v); save({ vol: v }); }} />
        <a className="lp-gramo-credit" href="/audio/xmas/CREDITS.txt" target="_blank" rel="noopener" title="Bản thu của ban nhạc Không quân Hoa Kỳ, thuộc phạm vi công cộng">nguồn nhạc</a>
      </div>
    </div>
  );
}
