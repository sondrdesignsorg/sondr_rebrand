import { heatBand } from '@/lib/integrations/health';

export function HeatBadge({ score, grade, kind }) {
  const band = heatBand(score);
  return (
    <span
      title={`${kind}: ${score == null ? 'no data' : `${score}/100`} (${band.label})`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 10px',
        border: '1px solid rgba(0,0,0,0.18)',
        background: 'rgb(255,255,255)',
        fontFamily: 'var(--font-mono)',
        fontSize: 10,
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        color: 'var(--ink-soft)',
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: band.color,
          display: 'inline-block',
        }}
      />
      {kind}
      <span style={{ color: 'var(--ink)', fontWeight: 600 }}>
        {score == null ? '–' : score}
      </span>
      {grade ? <span style={{ fontWeight: 600, color: 'var(--ink)' }}>{grade}</span> : null}
    </span>
  );
}
