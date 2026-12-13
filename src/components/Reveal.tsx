import React, { useEffect, useRef, useState } from 'react';

/*
  Fix Package Phase 8 — motion polish primitives.

  Reveal: staggered scroll-reveal for homepage sections. The wrapper
  starts invisible only once JS arms it (so no-JS / failed-JS never
  hides content), then plays a single <600ms fade-up animation when
  it enters the viewport. The animation ends with no transform left
  behind, so fixed/sticky descendants are never trapped in a new
  containing block. Under prefers-reduced-motion the CSS in
  index.css removes the animation entirely and content is static.

  CountUp: animated counter for REAL system numbers only (plan §10:
  no invented stats). Counts up over 550ms when first visible;
  reduced-motion shows the final value immediately.
*/

export const usePrefersReducedMotion = (): boolean => {
  const [reduced, setReduced] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    setReduced(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return reduced;
};

const useInViewOnce = <T extends HTMLElement>(threshold = 0.12) => {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -8% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return { ref, inView };
};

export const Reveal: React.FC<{
  children: React.ReactNode;
  /** Stagger delay in ms (kept small; total motion stays <600ms). */
  delay?: number;
  className?: string;
}> = ({ children, delay = 0, className }) => {
  const { ref, inView } = useInViewOnce<HTMLDivElement>();
  return (
    <div
      ref={ref}
      data-asa-reveal={inView ? 'visible' : 'pending'}
      className={`asa-reveal${inView ? ' asa-reveal-visible' : ''}${
        className ? ` ${className}` : ''
      }`}
      style={delay ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
};

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
export const toFaDigits = (n: number): string =>
  String(n).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);

export const CountUp: React.FC<{
  value: number;
  /** Render Persian digits (fa UI). */
  fa?: boolean;
  className?: string;
}> = ({ value, fa = false, className }) => {
  const reduced = usePrefersReducedMotion();
  const { ref, inView } = useInViewOnce<HTMLSpanElement>(0.4);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduced || value <= 0) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const DURATION = 550;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(value * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduced, value]);

  return (
    <span
      ref={ref}
      data-asa-countup={value}
      className={`tabular-nums${className ? ` ${className}` : ''}`}
    >
      {fa ? toFaDigits(display) : display}
    </span>
  );
};
