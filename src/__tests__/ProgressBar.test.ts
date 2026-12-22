import stripAnsi from 'strip-ansi';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ProgressBar } from '../ProgressBar.js';
import { Theme } from '../Theme.js';

import type { IProgressBarOptions } from '../ProgressBar.js';

const expectInitialState = (bar: ProgressBar): void => {
  expect(bar.ratio).toBe(ProgressBar.MIN_RATIO);
  expect(bar.percent).toBe(ProgressBar.MIN_PERCENT);
  expect(bar.ETA).toBe(ProgressBar.MIN_PERCENT);
};

describe('ProgressBar', (): void => {
  const template = ':bar :percent :etas :custom';
  const theme = new Theme();
  const options: IProgressBarOptions = { completeChar: '*', incompleteChar: '_' };
  const step = 1;
  const half = 2;
  let bar: ProgressBar;
  let before: number;

  it('Default', (): void => {
    bar = new ProgressBar(template, { total: step * half, ...options });

    expect(bar.percent).toBe(ProgressBar.MIN_PERCENT);
    expect(bar.ratio).toBe(ProgressBar.MIN_RATIO);
    expect(bar.start).toBeTruthy();
    expect(bar.end).toBeFalsy();
    expect(bar.rate).toBeFalsy();
    expect(bar.ETA).toBe(ProgressBar.MIN_PERCENT);
    expect(stripAnsi(bar.render(theme))).not.toContain('Infinity');
    expect(stripAnsi(bar.render(theme))).toContain('0.0s');
    expect(bar.isCompleted).toBeFalsy();

    bar.tick();

    expect(bar.percent).toBe(ProgressBar.MAX_PERCENT / half);
    expect(bar.ratio).toBe(ProgressBar.MAX_RATIO / half);
    expect(bar.start).toBeTruthy();
    expect(bar.end).toBeFalsy();
    expect(bar.elapsed).toBeTruthy();
    expect(bar.rate).toBeTruthy();
    expect(bar.ETA).toBeTruthy();
    expect(bar.isCompleted).toBeFalsy();

    bar.tick(step, { custom: 'test' });

    expect(bar.percent).toBe(ProgressBar.MAX_PERCENT);
    expect(bar.ratio).toBe(ProgressBar.MAX_RATIO);
    expect(bar.start).toBeTruthy();
    expect(bar.end).toBeTruthy();
    expect(bar.elapsed).toBeTruthy();
    expect(bar.rate).toBeTruthy();
    expect(bar.ETA).toBeFalsy();
    expect(bar.isCompleted).toBeTruthy();
    expect(stripAnsi(bar.render(theme))).toMatchSnapshot();
  });

  describe('Total', (): void => {
    it('Allows changes before the first tick', (): void => {
      bar = new ProgressBar(template, { total: 0, ...options });

      bar.total = 2;

      expectInitialState(bar);

      bar.total = 4;

      expectInitialState(bar);

      bar.total = 0;

      expectInitialState(bar);
      expect(bar.isCompleted).toBeFalsy();
    });

    it('Uses the latest total on the first tick', (): void => {
      vi.useFakeTimers();
      vi.setSystemTime(0);

      try {
        bar = new ProgressBar(':current/:total :percent :etas', { total: 2, ...options });
        vi.advanceTimersByTime(1000);
        bar.total = 4;

        expect(bar.elapsed).toBe(1000);
        expectInitialState(bar);

        bar.tick();

        expect(bar.ratio).toBe(0.25);
        expect(bar.percent).toBe(25);
        expect(bar.ETA).toBe(3000);
        expect(stripAnsi(bar.render(theme))).toBe('1/4 25% 3.0s');
      } finally {
        vi.useRealTimers();
      }
    });

    it('Updates derived properties when changed', (): void => {
      vi.useFakeTimers();
      vi.setSystemTime(0);

      try {
        bar = new ProgressBar(':current/:total :percent :etas', { total: 2, ...options });
        vi.advanceTimersByTime(1000);
        bar.tick();

        expect(bar.ratio).toBe(0.5);
        expect(bar.percent).toBe(50);
        expect(bar.ETA).toBe(1000);
        expect(stripAnsi(bar.render(theme))).toBe('1/2 50% 1.0s');

        bar.total = 4;

        expect(bar.ratio).toBe(0.25);
        expect(bar.percent).toBe(25);
        expect(bar.ETA).toBe(3000);
        expect(stripAnsi(bar.render(theme))).toBe('1/4 25% 3.0s');

        bar.total = 1;

        expect(bar.ratio).toBe(1);
        expect(bar.percent).toBe(100);
        expect(bar.ETA).toBe(0);
      } finally {
        vi.useRealTimers();
      }
    });

    it('Supports an unknown total', (): void => {
      bar = new ProgressBar(':current/:total :percent :etas', { total: 0, ...options });

      expectInitialState(bar);
      expect(bar.isCompleted).toBeFalsy();
      expect(stripAnsi(bar.render(theme))).toBe('0/0 0% 0.0s');

      bar.tick();

      expect(stripAnsi(bar.render(theme))).toBe('1/0 0% 0.0s');

      bar.total = 2;

      expect(bar.ratio).toBe(0.5);
      expect(bar.percent).toBe(50);
    });

    it('Requires a larger total after completion', (): void => {
      bar = new ProgressBar(template, { total: 2, ...options });
      bar.tick(2);

      expect(bar.isCompleted).toBeTruthy();
      expect((): void => {
        bar.total = 2;
      }).toThrow(RangeError);

      bar.total = 4;

      expect(bar.total).toBe(4);
      expect(bar.percent).toBe(50);
    });

    it('Rejects invalid values', (): void => {
      bar = new ProgressBar(template, { total: 10, ...options });
      bar.tick(2);

      [-1, 0, 1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY].forEach((value: number): void => {
        expect((): void => {
          bar.total = value;
        }).toThrow(RangeError);
      });
      expect(bar.total).toBe(10);
    });
  });

  describe('Statuses', (): void => {
    beforeEach((): void => {
      bar = new ProgressBar(template, options);
      before = new Date().getTime();
      bar.tick(bar.total / half);
    });

    it('Complete', (): void => {
      bar.complete();

      expect(bar.percent).toBe(ProgressBar.MAX_PERCENT);
      expect(stripAnsi(bar.render(theme))).toMatchSnapshot();
      expect(bar.isCompleted).toBeTruthy();
      expect(bar.end).toBeGreaterThanOrEqual(before);
      expect(bar.end).toBeLessThanOrEqual(new Date().getTime());
    });

    it('Skip', (): void => {
      bar.skip();

      expect(bar.percent).toBe(ProgressBar.MAX_PERCENT / half);
      expect(stripAnsi(bar.render(theme))).toMatchSnapshot();
    });

    it('Fail', (): void => {
      bar.fail();

      expect(bar.percent).toBe(ProgressBar.MAX_PERCENT / half);
      expect(stripAnsi(bar.render(theme))).toMatchSnapshot();
    });
  });
});
