"use client";

import { useLayoutEffect, useRef } from "react";

interface FitTextProps {
  text: string;
  className?: string;
  maxRem?: number;
  minRem?: number;
  rotateOnOverflow?: boolean;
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
  rotateOnOverflow = false,
}: FitTextProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const container = el.parentElement;
    if (!container) return;
    let active = true;

    const fit = () => {
      if (!active) return;
      el.classList.remove("fit_text_vertical");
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
        if (rotateOnOverflow && el.scrollWidth > el.clientWidth) {
          el.classList.add("fit_text_vertical");
          el.style.removeProperty("font-size");
        }
      }
    };

    fit();
    document.fonts?.ready.then(fit);

    let lastWidth = container.clientWidth;
    const ro = new ResizeObserver(() => {
      if (container.clientWidth !== lastWidth) {
        lastWidth = container.clientWidth;
        fit();
      }
    });
    ro.observe(container);
    return () => {
      active = false;
      ro.disconnect();
    };
  }, [text, maxRem, minRem, rotateOnOverflow]);

  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  );
}
