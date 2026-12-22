import { memo } from 'react';
import { useSlice } from '../core';

export const BrandMark = memo(function BrandMark({ subtitle }: { subtitle: string }) {
  const perfMode = useSlice('themes.look', (l) => l?.perf_mode ?? 'beauty');
  const animate = perfMode !== 'light';

  return (
    <div className="au-brand">
      <div className={animate ? 'au-brand__wrap is-float' : 'au-brand__wrap'}>
        <div className="au-brand__glow" aria-hidden="true" />
        {animate &&
          [0, 1, 2].map((i) => (
            <span
              key={i}
              aria-hidden="true"
              className="au-anim au-brand__sonar"
              style={{ animationDelay: `${i}s` }}
            />
          ))}
        <div className="au-brand__tile">
          <svg
            width="42"
            height="36"
            viewBox="277 311 470 401"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M430.0 365.1A89.1 89.1 0 0 1 594.0 365.1L736.9 700.0Q742.0 712.0 729.0 712.0L710.4 712.0Q697.4 712.0 692.3 700.0L556.2 381.2A48.1 48.1 0 0 0 467.8 381.2L331.7 700.0Q326.6 712.0 313.6 712.0L295.0 712.0Q282.0 712.0 287.1 700.0Z" />
            <rect x="488.0" y="474.0" width="48.0" height="196.0" rx="24.0" />
            <rect x="417.0" y="510.0" width="48.0" height="126.0" rx="24.0" />
            <rect x="559.0" y="510.0" width="48.0" height="126.0" rx="24.0" />
            <rect x="277.0" y="522.0" width="47.0" height="86.0" rx="23.5" />
            <rect x="700.0" y="522.0" width="47.0" height="86.0" rx="23.5" />
          </svg>
        </div>
      </div>
      <h1 className="au-brand__word">ByAzen</h1>
      <p className="au-brand__sub">{subtitle}</p>
    </div>
  );
});
