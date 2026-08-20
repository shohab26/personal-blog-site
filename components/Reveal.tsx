'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Fades elements marked `data-reveal` in as they enter the viewport.
 * Mounted once in the root layout; re-runs on navigation.
 */
export default function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (!targets.length) return;

    if (!('IntersectionObserver' in window)) {
      targets.forEach((t) => t.classList.add('in'));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -40px 0px', threshold: 0.05 }
    );

    targets.forEach((t, i) => {
      t.style.transitionDelay = `${Math.min(i, 6) * 45}ms`;
      io.observe(t);
    });

    return () => io.disconnect();
  }, [pathname]);

  return null;
}
