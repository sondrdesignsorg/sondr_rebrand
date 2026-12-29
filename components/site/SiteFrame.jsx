'use client';

import { useLayoutEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV } from '@/lib/siteData';
import { SondrIcon } from '@/components/navigation/SondrIcon';

function HomeIcon() {
  return (
    <span className="home-dot">
      <svg className="house-svg" width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g className="flame-group">
          <path className="flame f-left"    d="M4.5,11 C3.5,9 3,6.5 4.5,4 C5,2.5 6,1 6,1 C6,1 7,2.5 7.5,5 C8,7.5 7.5,9.5 7,11Z" fill="#FF4500"/>
          <path className="flame f-center"  d="M8.5,11 C7.5,8 7,5 9,2 C9.5,0.5 10.5,-1.5 11,-2 C11.5,-1.5 12.5,0.5 13,2 C15,5 14.5,8 13.5,11Z" fill="#FF4500"/>
          <path className="flame f-right"   d="M15,11 C14.5,9.5 14,7 15,4.5 C15.5,3 16.5,1.5 16.5,1.5 C16.5,1.5 17.5,3 18,5 C18.5,7.5 17.5,9.5 17,11Z" fill="#FF4500"/>
          <path className="flame fi-left"   d="M5.5,11 C5,9.5 5,7.5 5.5,5.5 C6,4 6.5,3 6.5,3 C6.5,3 7,4.5 7,6.5 C7,8.5 6.5,10 6,11Z" fill="#FFD700"/>
          <path className="flame fi-center" d="M10,11 C9.5,8 9,5 10.5,2.5 C11,1 11,0 11,0 C11,0 11.5,1 12,3 C13,5.5 12.5,8.5 12,11Z" fill="#FFD700"/>
          <path className="flame fi-right"  d="M15.5,11 C15,9 15,7.5 16,6 C16.5,4.5 16.5,3 16.5,3 C16.5,3 17.5,4.5 17.5,6.5 C17.5,8.5 16.5,10 16,11Z" fill="#FFD700"/>
        </g>
        <rect x="3" y="11" width="16" height="10" fill="currentColor" rx="0.5" />
        <rect className="house-window" x="4"  y="13" width="3"  height="2.5" rx="0.2" fill="var(--paper)" />
        <rect className="house-window" x="15" y="13" width="3"  height="2.5" rx="0.2" fill="var(--paper)" />
        <rect className="house-door"   x="8"  y="15" width="4"  height="6"   fill="var(--paper)" />
        <polygon className="house-roof" points="1,12 11,2 21,12" fill="currentColor" />
        <g className="smoke-group">
          <circle className="smoke smoke-l" cx="7"  cy="7" r="1.8" fill="rgba(90,90,90,0.75)"/>
          <circle className="smoke smoke-c" cx="11" cy="5" r="2.2" fill="rgba(70,70,70,0.75)"/>
          <circle className="smoke smoke-r" cx="15" cy="7" r="1.7" fill="rgba(90,90,90,0.75)"/>
        </g>
      </svg>
    </span>
  );
}

// A hand-drawn ring: ~2 slightly lopsided loops that start inside, overshoot
// and finish outside the start point, smoothed with Catmull-Rom curves so it
// reads as one relaxed pen stroke (and can be drawn with a single dash animation).
const SCRIBBLE_D = (() => {
  const loops = 2.15;
  const perLoop = 14;
  const n = Math.round(loops * perLoop);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const t = -2.9 + k * loops * 2 * Math.PI;
    // slow, low-frequency wobble only - no jitter
    const rx = 86 + 4 * Math.sin(t * 0.5 + 1) - 5 * (1 - k) + 3 * k;
    const ry = 27 + 2.5 * Math.cos(t * 0.5) - 3 * (1 - k) + 2 * k;
    const tilt = -0.06 + 0.05 * k;
    const ex = rx * Math.cos(t);
    const ey = ry * Math.sin(t);
    pts.push([
      95 + ex * Math.cos(tilt) - ey * Math.sin(tilt) + 2 * k,
      33 + ex * Math.sin(tilt) + ey * Math.cos(tilt) - 1.5 * k,
    ]);
  }
  const f = (v) => v.toFixed(1);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
})();

function NavCircle() {
  return (
    <svg className="nav-circle" viewBox="0 0 190 66" aria-hidden="true" preserveAspectRatio="none">
      <path d={SCRIBBLE_D} pathLength="1" fill="none" stroke="var(--tape-blue)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Every click re-scribbles the circle (remounting restarts the draw animation).
function NavLink({ href, current, onNavigate, children }) {
  const [clicks, setClicks] = useState(0);
  const [pending, setPending] = useState(false);
  const handle = () => {
    setClicks((c) => c + 1);
    setPending(true);
    setTimeout(() => setPending(false), 1400);
    onNavigate();
  };
  return (
    <Link href={href} className={'sondr-icon' + (current ? ' current' : '') + (pending ? ' scribbling' : '')} onClick={handle}>
      {children}
      <NavCircle key={clicks} />
    </Link>
  );
}

function Sidebar({ pathname, open, onClose }) {
  return (
    <>
      {open && <div className="nav-backdrop" onClick={onClose} />}
      <div className={`sidebar${open ? ' sidebar-open' : ''}`}>
        <div className="side-label">page navigation</div>
        <nav className="side-nav">
          <NavLink href="/" current={pathname === '/'} onNavigate={onClose}>
            <HomeIcon />
            <span className="lbl">home</span>
          </NavLink>
          {NAV.map((item) => (
            <NavLink key={item.id} href={item.href} current={pathname === item.href} onNavigate={onClose}>
              <SondrIcon name={item.icon} size={22} />
              <span className="lbl">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </>
  );
}

export function SiteFrame({ children }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  // Scrapbook assembly: stagger every polaroid / sticky / tape on the page and
  // hold the ones below the fold until they scroll into view. Runs before paint.
  useLayoutEffect(() => {
    const root = document.querySelector('.page-enter');
    if (!root) return undefined;
    const release = (el) => {
      el.classList.remove('sc-wait');
      el.querySelectorAll('.sc-wait').forEach((c) => c.classList.remove('sc-wait'));
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { release(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    let count = 0;
    let lastDelay = 0.1;
    root.querySelectorAll('.sc-polaroid, .sc-sticky, .sc-tape').forEach((el) => {
      const host = el.classList.contains('sc-tape') ? el.parentElement?.closest('.sc-polaroid, .sc-sticky') : null;
      let delay;
      if (el.classList.contains('sc-tape')) {
        delay = (host ? host._scDelay : lastDelay) + 0.5;
      } else {
        delay = 0.15 + Math.min(count++, 8) * 0.11;
        el._scDelay = delay;
        lastDelay = delay;
      }
      el.style.setProperty('--sc-d', `${delay.toFixed(2)}s`);
      if (host) {
        if (host.classList.contains('sc-wait')) el.classList.add('sc-wait');
        return;
      }
      const r = el.getBoundingClientRect();
      const inView = r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
      if (!inView) { el.classList.add('sc-wait'); io.observe(el); }
    });
    return () => io.disconnect();
  }, [pathname]);

  return (
    <div className={pathname === '/' ? 'is-home is-landing' : 'is-home'}>
      <Sidebar pathname={pathname} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="content">
        <header className="content-logo">
          <button
            type="button"
            className={`hamburger${menuOpen ? ' is-open' : ''}`}
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span />
            <span />
            <span />
          </button>
          <Link className="logo-strip" href="/" aria-label="Sondr Designs home">
            <img className="logo-tape" src="/assets/tape-cream.png" alt="" />
            <img className="logo-mark" src="/assets/sondr-icon-logo.png" alt="Sondr Designs" />
          </Link>
        </header>
        <div className="page-enter" key={pathname}>
          {children}
        </div>
      </div>
    </div>
  );
}
