"use client";

import { useLayoutEffect, useRef } from "react";

interface FitTextProps {
  text: string;
  className?: string;
  maxRem?: number;
  minRem?: number;
}

/**
 * Renders text at `maxRem`, shrinking the font until no word overflows the
 * element's width. Re-fits on resize and once web fonts have loaded.
 */
export default function FitText({
  text,
  className,
  maxRem = 3.2,
  minRem = 1.2,
}: FitTextProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const fit = () => {
      let size = maxRem;
      el.style.fontSize = `${size}rem`;
      if (el.scrollWidth > el.clientWidth) {
        let min = minRem;
        let max = maxRem;
        while (max - min > 0.1) {
          size = (min + max) / 2;
          el.style.fontSize = `${size}rem`;
          if (el.scrollWidth > el.clientWidth) max = size;
          else min = size;
        }
        el.style.fontSize = `${min}rem`;
      }
    };

    fit();
    document.fonts?.ready.then(fit);

    let lastWidth = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth !== lastWidth) {
        lastWidth = el.clientWidth;
        fit();
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [text, maxRem, minRem]);

  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  );
}
