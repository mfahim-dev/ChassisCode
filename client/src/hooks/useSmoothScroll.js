import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Controlled smooth scrolling synced with GSAP ScrollTrigger.
 * Only activates on fine-pointer devices when prefers-reduced-motion is not enabled,
 * leaving touch devices and reduced-motion users on native browser scrolling.
 */
export function useSmoothScroll(pathname) {
  const lenisRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }

    const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointerMq = window.matchMedia('(pointer: fine)');

    let lenis = null;
    let rafCallback = null;

    function teardown() {
      if (rafCallback) {
        gsap.ticker.remove(rafCallback);
        rafCallback = null;
      }
      if (lenis) {
        lenis.destroy();
        lenis = null;
      }
      lenisRef.current = null;
    }

    function setup() {
      teardown();
      if (reducedMotionMq.matches || !finePointerMq.matches) return;

      lenis = new Lenis({
        duration: 0.9,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        syncTouch: false,
      });

      lenis.on('scroll', ScrollTrigger.update);

      rafCallback = (time) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(rafCallback);
      gsap.ticker.lagSmoothing(0);
      lenisRef.current = lenis;
    }

    setup();

    const handlePreferenceChange = () => setup();
    reducedMotionMq.addEventListener?.('change', handlePreferenceChange);
    finePointerMq.addEventListener?.('change', handlePreferenceChange);

    return () => {
      reducedMotionMq.removeEventListener?.('change', handlePreferenceChange);
      finePointerMq.removeEventListener?.('change', handlePreferenceChange);
      teardown();
    };
  }, []);

  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
    ScrollTrigger.refresh();
  }, [pathname]);
}
