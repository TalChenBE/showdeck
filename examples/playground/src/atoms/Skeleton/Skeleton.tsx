import type { CSSProperties } from 'react';
import './Skeleton.css';

export interface SkeletonProps {
  /** `text` lines, a `box` (images, cards) or a `circle` (avatars). */
  shape?: 'text' | 'box' | 'circle';
  /** For text: how many lines. The last one is shorter, like a real paragraph. */
  lines?: number;
  /** Any CSS length. */
  width?: string;
  /** Any CSS length. Ignored for text. */
  height?: string;
  /** A name for the area, shown in templates (where real content will go). */
  label?: string;
}

/** A gray stand-in for content that is loading, or that a template leaves open. */
export function Skeleton({ shape = 'text', lines = 1, width, height, label }: SkeletonProps) {
  const style: CSSProperties = {
    ...(width ? { inlineSize: width } : {}),
    ...(height && shape !== 'text' ? { blockSize: height } : {}),
  };
  if (shape === 'text')
    return (
      <span className="vl-skeleton-lines" style={style} aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => (
          <span key={i} className="vl-skeleton vl-skeleton--text" />
        ))}
      </span>
    );
  return (
    <span className={`vl-skeleton vl-skeleton--${shape}`} style={style} aria-hidden="true">
      {label && <span className="vl-skeleton__label">{label}</span>}
    </span>
  );
}
