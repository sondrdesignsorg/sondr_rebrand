import React from 'react';

/**
 * Fastener — whatever is holding a card to the page: tape, corner tape, a pair
 * of small tapes, a push-pin or a paperclip. Absolutely positioned against the
 * nearest positioned parent (a polaroid face, a sticky note, a card). Jitter is
 * seeded so the same card always gets the same hand-placed look.
 */
function rand(seed, salt) {
  const str = `${seed}-${salt}`;
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return ((h >>> 0) % 1000) / 1000;
}

export const FASTENERS = ['tape', 'pin', 'clip', 'corner', 'tape-blue', 'double'];

const base = { position: 'absolute', pointerEvents: 'none', userSelect: 'none' };
const tapeShadow = 'drop-shadow(1px 2px 3px rgba(0,0,0,.24))';

function Tape({ src, style }) {
  return <img className="sc-tape" src={src} alt="" aria-hidden="true" draggable={false} style={{ ...base, height: 'auto', filter: tapeShadow, ...style }} />;
}

export function Fastener({ kind = 'tape', seed = 'x', assetBase = '', compact = false, style = {} }) {
  if (!kind || kind === 'none') return null;
  const cream = `${assetBase}assets/tape-cream.png`;
  const blue = `${assetBase}assets/tape-blue.png`;
  const j = (salt, amp) => (rand(seed, salt) - 0.5) * 2 * amp;

  if (kind === 'tape') {
    return <Tape src={cream} style={{ width: `${34 + j('w', 4)}%`, top: `${-6.5 + j('t', 1.2)}%`, left: `${33 + j('l', 8)}%`, rotate: `${-6 + j('r', 6)}deg`, zIndex: 3, ...style }} />;
  }
  if (kind === 'tape-blue') {
    // the blue tape art is a diagonal band; counter-rotate so it lies roughly flat
    return <Tape src={blue} style={{ width: `${44 + j('w', 4)}%`, top: `${-19 + j('t', 1.5)}%`, left: `${28 + j('l', 6)}%`, rotate: `${-24 + j('r', 5)}deg`, zIndex: 3, ...style }} />;
  }
  if (kind === 'corner') {
    return <Tape src={cream} style={{ width: compact ? '30%' : '36%', top: `${1 + j('t', 1)}%`, left: `${(compact ? -4 : -11) + j('l', 2)}%`, rotate: `${-40 + j('r', 4)}deg`, zIndex: 3, ...style }} />;
  }
  if (kind === 'double') {
    return (
      <>
        <Tape src={cream} style={{ width: compact ? '21%' : '25%', top: `${-3 + j('t', 1)}%`, left: `${(compact ? -2 : -7) + j('l', 1.5)}%`, rotate: `${-38 + j('r', 4)}deg`, zIndex: 3, ...style }} />
        <Tape src={cream} style={{ width: compact ? '21%' : '25%', top: `${-3 + j('t2', 1)}%`, right: `${(compact ? -2 : -7) + j('l2', 1.5)}%`, rotate: `${38 + j('r2', 4)}deg`, zIndex: 3, ...style }} />
      </>
    );
  }
  if (kind === 'pin') {
    return (
      <span
        className="sc-tape"
        aria-hidden="true"
        style={{
          ...base,
          width: 20, height: 20, borderRadius: '50%',
          top: -9, left: `calc(${50 + j('l', 14)}% - 10px)`,
          background: 'radial-gradient(circle at 35% 30%, #dcdcde, #8d8d91 60%, #6c6c70)',
          boxShadow: '1px 4px 4px rgba(0,0,0,.35)',
          zIndex: 3,
          ...style,
        }}
      />
    );
  }
  if (kind === 'clip') {
    return (
      <svg
        className="sc-tape"
        viewBox="0 0 50 122"
        aria-hidden="true"
        style={{ ...base, width: 24, height: 58, top: -16, right: `${11 + j('l', 5)}%`, rotate: `${6 + j('r', 8)}deg`, overflow: 'visible', zIndex: 3, ...style }}
      >
        <path d="M12 96 V24 a14 14 0 0 1 28 0 V100 a8.5 8.5 0 0 1 -17 0 V34" fill="none" stroke="rgba(0,0,0,.28)" strokeWidth="5" strokeLinecap="round" transform="translate(2 3)" />
        <path d="M12 96 V24 a14 14 0 0 1 28 0 V100 a8.5 8.5 0 0 1 -17 0 V34" fill="none" stroke="#7d7e82" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M12 96 V26" fill="none" stroke="#cfd0d3" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }
  return null;
}
