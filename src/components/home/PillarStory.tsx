'use client';

import { useEffect } from 'react';

const LARGE = '(min-width: 64rem)';

/**
 * Drives the pillar scene (renders nothing).
 *
 * Large screens: the section is a scroll runway with the scene pinned. Scroll progress picks the
 * current step (equal share of the runway each), swaps text + specimen, replays the specimen and
 * fills the progress rail. Anchor links to a pillar (#payments…) and the rail's segments scroll to
 * that step's share of the runway; the shared replay button replays the current specimen.
 *
 * Small screens: stacked pairs; each specimen builds once, when a third of it is on screen.
 *
 * Specimens that would come into view later start empty (idle), so nobody sees finished content
 * that then gets wiped; anything on screen at load keeps its finished state.
 */
export function PillarStory() {
  useEffect(() => {
    const story = document.querySelector<HTMLElement>('[data-story]');
    const pin = story?.querySelector<HTMLElement>('.story-pin');
    if (!story || !pin) return;
    const steps = Array.from(story.querySelectorAll<HTMLElement>('[data-step]'));
    const figures = Array.from(story.querySelectorAll<HTMLElement>('[data-figure]'));
    const fills = Array.from(story.querySelectorAll<HTMLElement>('[data-fill]'));
    const segments = Array.from(story.querySelectorAll<HTMLElement>('[data-goto]'));
    const count = steps.length;
    const large = window.matchMedia(LARGE);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    const play = (figure: HTMLElement) => {
      if (reduced.matches) return;
      figure.dataset.phase = 'idle';
      void figure.offsetWidth; // commit the idle state so the beats restart
      figure.dataset.phase = 'playing';
    };
    const belowFold = (el: Element) => el.getBoundingClientRect().top > window.innerHeight;

    /** Links inside hidden steps must not take keyboard focus. */
    const setFocusable = (step: HTMLElement, focusable: boolean) => {
      step.querySelectorAll<HTMLElement>('a, button').forEach((el) => {
        if (focusable) el.removeAttribute('tabindex');
        else el.setAttribute('tabindex', '-1');
      });
    };

    // ----- large screens: pinned scene -------------------------------------------------------
    let current = 0;
    // The pin's sticky offset (CSS `top`) is where the scene holds; progress runs over the runway.
    const stickTop = () => parseFloat(getComputedStyle(pin).top) || 0;
    const runway = () => story.getBoundingClientRect().height - pin.getBoundingClientRect().height;
    const progress = () => Math.min(1, Math.max(0, (stickTop() - story.getBoundingClientRect().top) / runway()));
    const scrollToStep = (index: number) => {
      const top = window.scrollY + story.getBoundingClientRect().top - stickTop();
      const y = top + runway() * ((index + 0.5) / count);
      window.scrollTo({ top: Math.round(y), behavior: reduced.matches ? 'auto' : 'smooth' });
    };

    const setCurrent = (index: number, replay: boolean) => {
      steps.forEach((step, i) => {
        const on = i === index;
        step.toggleAttribute('data-current', on);
        setFocusable(step, on);
      });
      figures.forEach((figure, i) => figure.toggleAttribute('data-current', i === index));
      segments.forEach((segment, i) => {
        if (i === index) segment.setAttribute('aria-current', 'step');
        else segment.removeAttribute('aria-current');
      });
      current = index;
      if (replay) play(figures[index]);
    };

    let frame = 0;
    const update = () => {
      frame = 0;
      if (!large.matches) return;
      const p = progress();
      fills.forEach((fill) => {
        const seg = Number(fill.dataset.fill);
        fill.style.transform = `scaleX(${Math.min(1, Math.max(0, p * count - seg))})`;
      });
      const index = Math.min(count - 1, Math.floor(p * count));
      const box = story.getBoundingClientRect();
      const inView = box.top < window.innerHeight * 0.85 && box.bottom > window.innerHeight * 0.15;
      if (index !== current) {
        // The step always follows the scroll, also away from the scene (no replay there), so the
        // scene never comes back on a stale step; a specimen that changed out of sight waits empty.
        setCurrent(index, inView);
        const outOfSight = box.top >= window.innerHeight || box.bottom <= 0;
        if (!inView && outOfSight && !reduced.matches) figures[index].dataset.phase = 'idle';
      }
      // Arriving at the scene: build the current specimen if it is waiting empty.
      if (inView && figures[current].dataset.phase === 'idle') play(figures[current]);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const onAnchor = (event: MouseEvent) => {
      if (!large.matches) return;
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      const index = steps.findIndex((step) => link && link.getAttribute('href') === `#${step.id}`);
      if (index < 0) return;
      event.preventDefault();
      history.replaceState(null, '', `#${steps[index].id}`);
      scrollToStep(index);
    };

    // ----- small screens: stacked pairs ------------------------------------------------------
    const pending = new Set<Element>();
    const figureObserver = new IntersectionObserver(
      (entries) => {
        if (large.matches) return;
        for (const entry of entries) {
          if (!entry.isIntersecting || !pending.has(entry.target)) continue;
          pending.delete(entry.target);
          play(entry.target as HTMLElement);
        }
      },
      { threshold: 0.35 }
    );

    // ----- set-up ------------------------------------------------------------------------------
    if (!reduced.matches) {
      if (large.matches) {
        if (belowFold(story)) figures[0].dataset.phase = 'idle';
      } else {
        for (const figure of figures) {
          if (belowFold(figure)) {
            figure.dataset.phase = 'idle';
            pending.add(figure);
          }
        }
      }
    }
    pending.forEach((figure) => figureObserver.observe(figure));
    steps.forEach((step, i) => setFocusable(step, !large.matches || i === 0));

    // Arriving with a pillar hash: go to that step of the scene.
    const hashIndex = steps.findIndex((step) => `#${step.id}` === window.location.hash);
    if (hashIndex >= 0 && large.matches) requestAnimationFrame(() => scrollToStep(hashIndex));

    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      // A figure's own button (small screens) or the scene's shared one (the current specimen).
      const replay = target?.closest('[data-replay]');
      if (replay) play(replay.closest<HTMLElement>('[data-figure]') ?? figures[current]);
      const goto = target?.closest<HTMLElement>('[data-goto]');
      if (goto) scrollToStep(Number(goto.dataset.goto));
    };
    const onBreakpoint = () => {
      steps.forEach((step, i) => setFocusable(step, !large.matches || i === current));
      schedule();
    };

    story.addEventListener('click', onClick);
    document.addEventListener('click', onAnchor);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    large.addEventListener('change', onBreakpoint);
    schedule();

    return () => {
      if (frame) cancelAnimationFrame(frame);
      figureObserver.disconnect();
      story.removeEventListener('click', onClick);
      document.removeEventListener('click', onAnchor);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      large.removeEventListener('change', onBreakpoint);
    };
  }, []);

  return null;
}
