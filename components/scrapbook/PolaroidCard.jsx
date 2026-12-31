'use client';

import React from 'react';
import { Fastener } from './Fastener';

// Deterministic 0..1 pseudo-random, so the same card always renders the
// same "handmade" jitter (no hydration mismatch), but different cards
// (different seeds) don't look machine-stamped identical.
function seededRand(seed, salt) {
  const str = `${seed}-${salt}`;
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return ((h >>> 0) % 1000) / 1000;
}

export function PolaroidCard({
  src,
  tint,
  caption,
  tilt = -2,
  width,
  assetBase = '',
  email,
  comingSoon = false,
  onClick,
  style = {},
  tape = false,
  fastener,
  ...rest
}) {
  const frame = `${assetBase}assets/polaroid-frame.png`;
  const sizing = width ? { width, height: width * (951 / 731) + 8 } : { width: '100%', aspectRatio: '731 / 959' };

  const seed = caption || src || String(tilt);
  const shadowY = 5 + seededRand(seed, 'sy') * 4; // 5..9
  const shadowBlur = 12 + seededRand(seed, 'sb') * 8; // 12..20
  const shadowAlpha = 0.15 + seededRand(seed, 'sa') * 0.09; // .15..24

  const front = (
    <>
      {(fastener || tape) && <Fastener kind={fastener || 'tape'} seed={seed} assetBase={assetBase} compact={!width} />}
      <div style={{ position: 'relative', width: '100%', aspectRatio: '731 / 951' }}>
        <div
          style={{
            position: 'absolute',
            top: '5.5%', left: '9%', right: '9%', bottom: '17%',
            zIndex: 1, // photo sits above the frame; the frame art has a placeholder fill in its window
            backgroundColor: tint || 'var(--paper-edge)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundImage: src ? `url(${src})` : 'none',
          }}
        />
        {comingSoon && (
          <div style={{
            position: 'absolute',
            left: '9%', right: '9%', bottom: '18%',
            background: 'rgba(0,81,255,0.88)',
            color: '#fff',
            fontFamily: 'var(--font-mono)',
            fontSize: 10,
            letterSpacing: '.18em',
            padding: '6px 0',
            textAlign: 'center',
            zIndex: 2,
            textTransform: 'lowercase',
          }}>
            coming soon
          </div>
        )}
        <img
          src={frame}
          alt=""
          aria-hidden="true"
          draggable={false}
          style={{ position: 'relative', display: 'block', width: '100%', height: 'auto', pointerEvents: 'none' }}
        />
      </div>
      {caption != null && (
        <figcaption
          style={{
            position: 'absolute',
            left: '9%', right: '9%', bottom: '10%',
            fontFamily: 'var(--font-mono)',
            fontSize: width ? '13px' : 'clamp(8px, 2.3vw, 11px)',
            letterSpacing: width ? 'var(--tracking-wide)' : '.04em',
            lineHeight: 1.2,
            color: 'var(--ink)',
            textAlign: 'center',
          }}
        >
          {caption}
        </figcaption>
      )}
    </>
  );

  if (email) {
    return (
      <div
        className="sondr-flip sc-polaroid"
        style={{
          ...sizing,
          perspective: 800,
          transform: `rotate(${tilt}deg)`,
          cursor: 'pointer',
          ...style,
        }}
        {...rest}
      >
        <figure
          className="sondr-flip-inner"
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            margin: 0,
            transition: 'transform 520ms cubic-bezier(0.37,0,0.63,1)',
            transformStyle: 'preserve-3d',
            WebkitTransformStyle: 'preserve-3d',
          }}
        >
          {/* FRONT */}
          <div
            style={{
              position: 'absolute', inset: 0,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(0deg) translateZ(0.1px)',
              filter: `drop-shadow(0 1px 2px rgba(0,0,0,0.18)) drop-shadow(0 ${shadowY}px ${shadowBlur}px rgba(0,0,0,${shadowAlpha}))`,
            }}
          >
            {front}
          </div>

          {/* BACK */}
          <div
            style={{
              position: 'absolute', inset: 0,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg) translateZ(0.1px)',
              background: 'var(--paper-white)',
              boxShadow: 'inset 0 0 0 1px var(--ink), 0 6px 14px rgba(0,0,0,0.20)',
              padding: '26px 22px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              backgroundImage: 'repeating-linear-gradient(transparent 0 27px, rgba(0,81,255,0.12) 27px 28px)',
            }}
          >
            {caption && (
              <span style={{ fontFamily: 'var(--font-display)', textTransform: 'uppercase', letterSpacing: 'var(--tracking-wide)', fontWeight: 500, fontSize: 18, lineHeight: 1.1, color: 'var(--ink)' }}>
                {caption}
              </span>
            )}
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '.16em', color: 'var(--ink-soft)', marginTop: 10 }}>
              email
            </span>
            <a
              href={`mailto:${email}`}
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 13,
                letterSpacing: '.08em',
                color: 'var(--tape-blue)',
                marginTop: 6,
                textDecoration: 'none',
                lineHeight: 1.4,
                wordBreak: 'break-all',
              }}
            >
              {email}
            </a>
            <span aria-hidden="true" style={{ marginTop: 'auto', paddingTop: 20, fontFamily: 'var(--font-mono)', fontSize: 22, color: 'var(--tape-blue)' }}>↩</span>
          </div>
        </figure>

        <style>{`
          .sondr-flip:hover .sondr-flip-inner,
          .sondr-flip:focus-within .sondr-flip-inner { transform: rotateY(180deg); }
        `}</style>
      </div>
    );
  }

  return (
    <figure
      className="sc-polaroid"
      onClick={onClick}
      style={{
        position: 'relative',
        width,
        margin: 0,
        transform: `rotate(${tilt}deg)`,
        cursor: onClick ? 'pointer' : 'default',
        filter: `drop-shadow(0 1px 2px rgba(0,0,0,0.18)) drop-shadow(0 ${shadowY}px ${shadowBlur}px rgba(0,0,0,${shadowAlpha}))`,
        transition: 'transform 160ms ease',
        ...style,
      }}
      onMouseEnter={(e) => { e.currentTarget.style.transform = `rotate(${tilt}deg) translateY(-4px)`; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = `rotate(${tilt}deg) translateY(0)`; }}
      {...rest}
    >
      {front}
    </figure>
  );
}
