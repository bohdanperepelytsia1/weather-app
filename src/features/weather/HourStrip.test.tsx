import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { t } from '../../i18n';
import { HourStrip } from './HourStrip';

const hours = Array.from({ length: 24 }, (_, h) => ({
  time: `2026-12-05T${String(h).padStart(2, '0')}:00`,
  temperature: -h,
  weatherCode: 3,
  precipitationProbability: 10,
  isDay: true,
}));

afterEach(() => {
  vi.restoreAllMocks();
});

/** jsdom has no layout: give the scroller a size and a scroll position. */
function layOut(scroller: HTMLElement, scrollLeft: number) {
  Object.defineProperty(scroller, 'clientWidth', { configurable: true, value: 300 });
  Object.defineProperty(scroller, 'scrollWidth', { configurable: true, value: 1000 });
  scroller.scrollLeft = scrollLeft;
  fireEvent.scroll(scroller);
}

describe('HourStrip arrows (for a mouse)', () => {
  function setup() {
    const { container } = render(
      <>
        <h3 id="title">Години</h3>
        <HourStrip
          hours={hours}
          cityNow={{ date: '2026-12-04', time: '12:00' }}
          labelledBy="title"
        />
      </>,
    );
    const arrow = (title: string) => {
      const button = container.querySelector<HTMLButtonElement>(`button[title="${title}"]`);
      if (!button) throw new Error(`no arrow ${title}`);
      return button;
    };
    return {
      scroller: screen.getByRole('region', { name: 'Години' }),
      earlier: arrow(t.forecast.earlierHours),
      later: arrow(t.forecast.laterHours),
    };
  }

  it('show only towards the hours that are out of view', () => {
    const { scroller, earlier, later } = setup();

    layOut(scroller, 0);
    expect(earlier).not.toBeVisible();
    expect(later).toBeVisible();

    layOut(scroller, 350);
    expect(earlier).toBeVisible();
    expect(later).toBeVisible();

    layOut(scroller, 700);
    expect(earlier).toBeVisible();
    expect(later).not.toBeVisible();
  });

  it('fade the edges only where hours are hidden behind them', () => {
    const { scroller } = setup();

    layOut(scroller, 0);
    expect(scroller).toHaveAttribute('data-at-start');
    expect(scroller).not.toHaveAttribute('data-at-end');

    layOut(scroller, 350);
    expect(scroller).not.toHaveAttribute('data-at-start');
    expect(scroller).not.toHaveAttribute('data-at-end');

    layOut(scroller, 700);
    expect(scroller).not.toHaveAttribute('data-at-start');
    expect(scroller).toHaveAttribute('data-at-end');
  });

  it('scroll by most of the visible width', () => {
    const { scroller, later, earlier } = setup();
    const scrollBy = vi.spyOn(scroller, 'scrollBy');
    layOut(scroller, 350);

    fireEvent.click(later);
    expect(scrollBy).toHaveBeenLastCalledWith(expect.objectContaining({ left: 240 }));
    fireEvent.click(earlier);
    expect(scrollBy).toHaveBeenLastCalledWith(expect.objectContaining({ left: -240 }));
  });

  it('stay out of the tab order: the strip itself scrolls with the keyboard', () => {
    const { scroller, earlier, later } = setup();
    expect(scroller).toHaveAttribute('tabindex', '0');
    expect(earlier).toHaveAttribute('tabindex', '-1');
    expect(later).toHaveAttribute('tabindex', '-1');
  });
});
