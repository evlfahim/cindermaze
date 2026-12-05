import { describe, it, expect, vi } from 'vitest';
import { keyToDirection, keyToAction, swipeToDirection, InputController } from '../src/ui/input';

describe('keyToDirection', () => {
  it('maps arrows and WASD', () => {
    expect(keyToDirection('ArrowUp')).toEqual({ dx: 0, dy: -1 });
    expect(keyToDirection('w')).toEqual({ dx: 0, dy: -1 });
    expect(keyToDirection('ArrowDown')).toEqual({ dx: 0, dy: 1 });
    expect(keyToDirection('s')).toEqual({ dx: 0, dy: 1 });
    expect(keyToDirection('ArrowLeft')).toEqual({ dx: -1, dy: 0 });
    expect(keyToDirection('a')).toEqual({ dx: -1, dy: 0 });
    expect(keyToDirection('ArrowRight')).toEqual({ dx: 1, dy: 0 });
    expect(keyToDirection('d')).toEqual({ dx: 1, dy: 0 });
  });
  it('returns null for other keys', () => {
    expect(keyToDirection('x')).toBeNull();
    expect(keyToDirection('Enter')).toBeNull();
  });
});

describe('keyToAction', () => {
  it('maps Enter/space to start and r to reset', () => {
    expect(keyToAction('Enter')).toBe('start');
    expect(keyToAction(' ')).toBe('start');
    expect(keyToAction('r')).toBe('reset');
    expect(keyToAction('R')).toBe('reset');
    expect(keyToAction('q')).toBeNull();
  });
});

describe('swipeToDirection', () => {
  it('returns null below threshold', () => {
    expect(swipeToDirection(5, 5)).toBeNull();
  });
  it('picks dominant axis', () => {
    expect(swipeToDirection(50, 10)).toEqual({ dx: 1, dy: 0 });
    expect(swipeToDirection(-50, 10)).toEqual({ dx: -1, dy: 0 });
    expect(swipeToDirection(10, -40)).toEqual({ dx: 0, dy: -1 });
    expect(swipeToDirection(10, 40)).toEqual({ dx: 0, dy: 1 });
  });
});

function fakeTarget() {
  const listeners: Record<string, Function[]> = {};
  return {
    addEventListener: vi.fn((t: string, fn: Function) => { (listeners[t] ??= []).push(fn); }),
    removeEventListener: vi.fn((t: string, fn: Function) => {
      listeners[t] = (listeners[t] ?? []).filter(f => f !== fn);
    }),
    emit(t: string, ev: any) { (listeners[t] ?? []).forEach(f => f(ev)); },
  };
}

describe('InputController', () => {
  it('routes keydown to handlers and prevents default', () => {
    const target = fakeTarget();
    const handlers = { move: vi.fn(), start: vi.fn(), reset: vi.fn() };
    const c = new InputController(target as any, handlers);
    c.attach();
    const preventDefault = vi.fn();
    target.emit('keydown', { key: 'ArrowUp', preventDefault });
    expect(handlers.move).toHaveBeenCalledWith(0, -1);
    expect(preventDefault).toHaveBeenCalled();
    target.emit('keydown', { key: 'Enter', preventDefault: vi.fn() });
    expect(handlers.start).toHaveBeenCalled();
    target.emit('keydown', { key: 'r', preventDefault: vi.fn() });
    expect(handlers.reset).toHaveBeenCalled();
    c.detach();
  });

  it('routes touch swipe to move', () => {
    const target = fakeTarget();
    const handlers = { move: vi.fn(), start: vi.fn(), reset: vi.fn() };
    const c = new InputController(target as any, handlers);
    c.attach();
    target.emit('touchstart', { changedTouches: [{ clientX: 100, clientY: 100 }], preventDefault: vi.fn() });
    target.emit('touchend', { changedTouches: [{ clientX: 160, clientY: 105 }], preventDefault: vi.fn() });
    expect(handlers.move).toHaveBeenCalledWith(1, 0);
    c.detach();
  });

  it('ignores short swipes', () => {
    const target = fakeTarget();
    const handlers = { move: vi.fn(), start: vi.fn(), reset: vi.fn() };
    const c = new InputController(target as any, handlers);
    c.attach();
    target.emit('touchstart', { changedTouches: [{ clientX: 100, clientY: 100 }], preventDefault: vi.fn() });
    target.emit('touchend', { changedTouches: [{ clientX: 110, clientY: 105 }], preventDefault: vi.fn() });
    expect(handlers.move).not.toHaveBeenCalled();
    c.detach();
  });
});

describe('InputController — input focus guard', () => {
  it('ignores keys when focus is in an input', () => {
    const target = fakeTarget();
    const handlers = { move: vi.fn(), start: vi.fn(), reset: vi.fn() };
    const c = new InputController(target as any, handlers);
    c.attach();
    target.emit('keydown', { key: 'ArrowUp', preventDefault: vi.fn(), target: { tagName: 'INPUT' } });
    target.emit('keydown', { key: 'Enter', preventDefault: vi.fn(), target: { tagName: 'INPUT' } });
    expect(handlers.move).not.toHaveBeenCalled();
    expect(handlers.start).not.toHaveBeenCalled();
    target.emit('keydown', { key: 'ArrowUp', preventDefault: vi.fn(), target: { tagName: 'CANVAS' } });
    expect(handlers.move).toHaveBeenCalledWith(0, -1);
    c.detach();
  });
});
