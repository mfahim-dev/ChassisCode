import { useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Purposeful, reduced-motion-safe GSAP reveal for ChassisCode editorial sections.
 * Uses useLayoutEffect and gsap.matchMedia() to avoid 1-frame FOUC and react
 * cleanly to prefers-reduced-motion changes.
 */
export function useGsapReveal(containerRef, deps = []) {
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const mm = gsap.matchMedia();

    mm.add(
      '(prefers-reduced-motion: no-preference)',
      () => {
        const heroItems = el.querySelectorAll('[data-reveal="hero"]');
        if (heroItems.length > 0) {
          gsap.from(heroItems, {
            y: 18,
            opacity: 0,
            duration: 0.55,
            stagger: 0.08,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          });
        }

        const scrollItems = el.querySelectorAll('[data-reveal="scroll"]');
        scrollItems.forEach((item) => {
          gsap.from(item, {
            y: 16,
            opacity: 0,
            duration: 0.45,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: item,
              start: 'top 92%',
              once: true,
            },
          });
        });
      },
      el
    );

    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
