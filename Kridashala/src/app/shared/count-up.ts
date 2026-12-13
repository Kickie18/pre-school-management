import { Directive, ElementRef, effect, inject, input } from '@angular/core';

/**
 * Counts a number up from its previous value to the new one, so dashboard figures
 * visibly "arrive" when data loads or changes. Honours prefers-reduced-motion.
 * Usage: <b [countUp]="kidPct()" suffix="%"></b>
 */
@Directive({ selector: '[countUp]' })
export class CountUp {
  readonly value = input.required<number>({ alias: 'countUp' });
  readonly suffix = input('');
  readonly duration = input(900);

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private shown = 0;
  private frame = 0;

  constructor() {
    effect((onCleanup) => {
      const to = Math.round(this.value());
      const suffix = this.suffix();
      this.el.setAttribute('aria-label', `${to}${suffix}`);
      const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce || to === this.shown) { this.render(to, suffix); return; }

      const from = this.shown;
      const start = performance.now();
      const ms = this.duration();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / ms);
        const eased = 1 - Math.pow(1 - t, 4);
        this.render(Math.round(from + (to - from) * eased), suffix);
        if (t < 1) this.frame = requestAnimationFrame(tick);
      };
      this.frame = requestAnimationFrame(tick);
      onCleanup(() => cancelAnimationFrame(this.frame));
    });
  }

  private render(n: number, suffix: string) {
    this.shown = n;
    this.el.textContent = `${n}${suffix}`;
  }
}
