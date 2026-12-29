import * as React from 'react';

/*
 * HeroCollage — the right-hand scrapbook pile on the landing page.
 *
 * Every coordinate below is in "design pixels" taken from the 2120 x 1202
 * landing-page comp, relative to the collage origin (X0, 0). CSS turns one
 * design pixel into `var(--u)`, so the whole pile scales with the viewport.
 * All artwork is original: procedural textures + hand-drawn SVG, no stock.
 */

const X0 = 1230;

// place(x, y, w, h, rotate) -> inline custom properties, in comp coordinates
const place = (x, y, w, h, r = 0, d = 0) => ({
  '--d': d, // entrance delay, seconds
  '--x': x - X0,
  '--y': y,
  '--w': w,
  '--h': h,
  '--r': `${r}deg`,
});

function TornFilters() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <filter id="h-torn" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.055" numOctaves="3" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="13" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="h-torn-soft" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="9" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}

// Clipped shape wrapped in a displacement filter: torn, slightly fibrous edges.
function Torn({ clip, className, children, filter = 'h-torn' }) {
  return (
    <div className="hc-fill" style={{ filter: `url(#${filter})` }}>
      <div className={`hc-fill ${className}`} style={{ clipPath: clip }}>{children}</div>
    </div>
  );
}

function Wireframe() {
  let i = 0;
  const s = { stroke: '#5b5b58', strokeWidth: 1.7, fill: 'none', strokeLinecap: 'round' };
  // each stroke is "drawn" in sequence, like sketching the layout
  const P = (d, extra = {}) => {
    const n = i++;
    return <path key={n} className="hc-draw" pathLength="1" d={d} {...s} {...extra} style={{ '--d': (1.05 + n * 0.09).toFixed(2) }} />;
  };
  return (
    <svg className="hc-fill" viewBox="0 0 540 620" aria-hidden="true">
      {P('M68 153 L291 150 L289 312 L66 310 Z')}
      {P('M68 153 L289 312 M291 150 L66 310', { strokeWidth: 1.3 })}
      {P('M62 348 L296 332')}
      {P('M72 375 L222 366')}
      {P('M78 398 L160 394')}
      {P('M312 122 L318 452', { strokeWidth: 1.3 })}
      {[[98, 415], [176, 405], [255, 392]].map(([x, y]) => (
        <React.Fragment key={x}>
          {P(`M${x} ${y} h56 v66 h-56 Z`)}
          {P(`M${x} ${y} l56 66 M${x + 56} ${y} l-56 66`, { strokeWidth: 1.2 })}
        </React.Fragment>
      ))}
      {P('M100 505 L240 493')}
      {P('M110 532 L180 528')}
    </svg>
  );
}

function Paperclip() {
  return (
    <svg className="hc-fill" viewBox="0 0 50 122" aria-hidden="true" style={{ overflow: 'visible' }}>
      <path d="M12 96 V24 a14 14 0 0 1 28 0 V100 a8.5 8.5 0 0 1 -17 0 V34" fill="none" stroke="rgba(0,0,0,.28)" strokeWidth="5" strokeLinecap="round" transform="translate(2 2)" />
      <path d="M12 96 V24 a14 14 0 0 1 28 0 V100 a8.5 8.5 0 0 1 -17 0 V34" fill="none" stroke="#7d7e82" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M12 96 V26" fill="none" stroke="#c9cacd" strokeWidth="1.2" strokeLinecap="round" transform="translate(-0.6 0)" />
    </svg>
  );
}

function Pin({ style, d = 0 }) {
  return (
    <span
      className="hc-pin"
      aria-hidden="true"
      style={{
        position: 'absolute',
        width: 'calc(20 * var(--u))',
        height: 'calc(20 * var(--u))',
        borderRadius: '50%',
        background: 'radial-gradient(circle at 35% 30%, #d4d4d6, #8d8d91 60%, #6c6c70)',
        boxShadow: '1px 3px 3px rgba(0,0,0,.35)',
        '--d': d,
        ...style,
      }}
    />
  );
}

export function HeroCollage() {
  return (
    <div className="hc" aria-hidden="true">
      <TornFilters />
      <div className="hc-stage">
        {/* blueprint grid, bottom right */}
        <svg className="hc-blueprint hc-a-fade" viewBox="0 0 310 330" style={{ '--x': 1810 - X0, '--y': 880, '--w': 310, '--h': 322, '--d': 2.0 }}>
          <defs>
            <pattern id="hc-bp" width="56" height="56" patternUnits="userSpaceOnUse">
              <path d="M56 0 H0 V56" fill="none" stroke="#6f95e6" strokeWidth="1.4" />
              <path d="M28 0 V56 M0 28 H56" fill="none" stroke="#6f95e6" strokeWidth=".6" />
            </pattern>
            <linearGradient id="hc-bp-fade" x1="1" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#fff" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <mask id="hc-bp-mask"><rect width="310" height="330" fill="url(#hc-bp-fade)" /></mask>
          </defs>
          <rect width="310" height="330" fill="url(#hc-bp)" mask="url(#hc-bp-mask)" opacity=".75" />
        </svg>

        {/* blue grid paper (sits under everything) */}
        <div className="hc-item hc-shadow hc-a-land" style={place(1368, 268, 478, 625, 0, 0.35)}>
          <img className="hc-fill" src="/assets/home/paper-blue.png" alt="" />
        </div>

        {/* torn concept sheet */}
        <div className="hc-item hc-shadow hc-a-land" style={place(1228, 118, 545, 625, -1.5, 0.6)}>
          <Torn className="hc-sheet" clip="polygon(1% 15%, 36% 9%, 62% 4%, 94% 1%, 97% 27%, 98% 49%, 70% 60%, 44% 83%, 12% 100%, 8% 56%)" />
          <Wireframe />
          <span className="hc-mono hc-concept hc-a-fade" style={{ '--d': 1.0 }}>01 / CONCEPT</span>
          <span className="hc-hand hc-scrawl hc-a-write" style={{ '--d': 1.9 }}>web<br />brand<br />interiors</span>
          <span className="hc-dash hc-a-fade" style={{ '--d': 2.5 }} />
        </div>

        {/* label strip */}
        <div className="hc-item hc-label hc-a-slide" style={place(1420, 688, 300, 64, -4, 1.7)}>
          <span className="hc-mono">raw · organic · personal</span>
        </div>

        {/* paperclip */}
        <div className="hc-item hc-a-clip" style={place(1668, 102, 54, 124, 2, 1.45)}><Paperclip /></div>

        {/* sticky note */}
        <div className="hc-item hc-sticky hc-a-land" style={place(1766, 200, 318, 256, 4, 1.0)}>
          <p>since 2024 –<br />we build sites<br />with a soul.</p>
          <span className="hc-curl" />
        </div>
        <span className="hc-item hc-tape hc-a-slap" style={place(1874, 178, 122, 52, -3, 1.55)} />

        {/* concrete photo */}
        <div className="hc-item hc-shadow hc-a-land" style={place(1736, 480, 342, 450, 2, 1.25)}>
          <Torn className="hc-photo-wrap" filter="h-torn-soft" clip="polygon(0 0, 100% 0, 100% 91%, 88% 95%, 71% 92%, 52% 96%, 33% 93%, 14% 97%, 0 94%)">
            <img src="/assets/home/concrete.jpg" alt="" />
          </Torn>
        </div>
        <span className="hc-item hc-tape hc-a-slap" style={place(1858, 464, 124, 56, 1, 1.8)} />

        {/* swatches */}
        <div className="hc-item hc-card hc-a-land" style={place(1290, 792, 176, 220, -6, 1.4)}>
          <img className="hc-paint" src="/assets/home/paint-blue.png" alt="" />
          <Pin d={1.95} style={{ left: 'calc(48 * var(--u))', top: 'calc(10 * var(--u))' }} />
          <span className="hc-mono hc-cap" style={{ top: 'calc(160 * var(--u))' }}>PANTONE<br />2935 C</span>
        </div>
        <div className="hc-item hc-card hc-a-land" style={place(1466, 804, 166, 226, 3, 1.6)}>
          <img className="hc-stone" src="/assets/home/limestone.jpg" alt="" />
          <Pin d={2.15} style={{ left: 'calc(76 * var(--u))', top: 'calc(6 * var(--u))' }} />
          <span className="hc-mono hc-cap" style={{ top: 'calc(158 * var(--u))' }}>LIMESTONE<br />TEXTURE</span>
        </div>

        {/* margin doodles */}
        <svg className="hc-doodle" viewBox="0 0 890 1202" preserveAspectRatio="none">
          <g transform={`translate(${-X0} 0)`} fill="none" stroke="#2a2a2a" strokeLinecap="round" strokeLinejoin="round">
            <path className="hc-draw hc-draw-slow" pathLength="1" style={{ '--d': 2.1 }} d="M1727 888 C1694 958 1628 1006 1566 1046 C1518 1080 1524 1128 1572 1138 C1624 1142 1652 1118 1668 1098" strokeWidth="2.3" />
            <path className="hc-draw" pathLength="1" style={{ '--d': 0.4 }} d="M2008 58 H2100 M2062 28 V116" strokeWidth="2" stroke="#444" />
          </g>
        </svg>
        <span className="hc-item hc-hand hc-details hc-a-write" style={place(1664, 1000, 130, 76, -17, 2.6)}>details<br />matter.</span>
        <span className="hc-item hc-hand hc-coords hc-a-fade" style={place(1942, 1066, 120, 70, -14, 2.9)}>35.6761° N<br />139.6503° E</span>
      </div>
    </div>
  );
}
