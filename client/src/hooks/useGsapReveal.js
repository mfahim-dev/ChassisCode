import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Purposeful, reduced-motion-safe GSAP reveal for ChassisCode editorial sections.
 * Animates elements marked with [data-reveal="hero"] immediately and [data-reveal="scroll"]
 * smoothly as they enter the viewport.
 */
export function useGsapReveal(containerRef, deps = []) {
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    const ctx = gsap.context(() => {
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
    }, el);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
