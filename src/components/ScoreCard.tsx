'use client';

import { useState, useEffect, useRef } from 'react';

interface ScoreCardProps {
  label: string;
  score: number;
  size?: 'sm' | 'md' | 'lg';
}

function getScoreColor(score: number): string {
  if (score >= 80) return 'var(--success)';
  if (score >= 60) return 'var(--warning)';
  return 'var(--danger)';
}

function getScoreTextColor(score: number): string {
  if (score >= 80) return 'var(--success-text)';
  if (score >= 60) return 'var(--warning-text)';
  return 'var(--danger-text)';
}

function getScoreLabel(score: number): string {
  if (score >= 80) return 'Good';
  if (score >= 60) return 'Needs Work';
  return 'Poor';
}

function useAnimatedCounter(target: number, duration: number = 600, enabled: boolean = false): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!enabled) return;

    let start: number | null = null;
    let rafId: number;

    function step(timestamp: number) {
      if (start === null) start = timestamp;
      const elapsed = timestamp - start;
      const progress = Math.min(elapsed / duration, 1);
      // Cubic ease-out: 1 - (1 - t)^3
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));

      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    }

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration, enabled]);

  return enabled ? value : target;
}

export default function ScoreCard({ label, score, size = 'md' }: ScoreCardProps) {
  const color = getScoreColor(score);
  const textColor = getScoreTextColor(score);
  const scoreLabel = getScoreLabel(score);
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const animatedScore = useAnimatedCounter(score, 600, isVisible);

  const dimensions = { sm: 80, md: 120, lg: 200 };
  const dim = dimensions[size];
  const strokeWidth = size === 'sm' ? 6 : 8;
  const radius = (dim - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (animatedScore / 100) * circumference;
  const center = dim / 2;
  const fontSize = size === 'sm' ? 'text-lg' : size === 'md' ? 'text-2xl' : 'text-4xl';

  return (
    <div className="flex flex-col items-center gap-2" ref={ref}>
      <div className="relative" style={{ width: dim, height: dim }}>
        <svg width={dim} height={dim} className="transform -rotate-90">
          {/* Glow filter */}
          <defs>
            <filter id={`glow-${label.replace(/\s/g, '-')}`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="var(--border)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-1000 ease-out"
            style={{ opacity: 0.15 }}
            filter={`url(#glow-${label.replace(/\s/g, '-')})`}
          />
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`${fontSize} font-bold animate-count-up`} style={{ color: textColor }}>{animatedScore}</span>
          {size !== 'sm' && (
            <span className="text-xs text-muted">{scoreLabel}</span>
          )}
        </div>
      </div>
      <span className="text-xs font-semibold uppercase tracking-[0.08em] text-foreground">{label}</span>
    </div>
  );
}
