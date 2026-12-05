// Keyboard and touch controls feeding core game actions.
// DOM-dependent; core logic stays pure.

export interface InputHandlers {
  move(dx: number, dy: number): void;
  start(): void;
  reset(): void;
}

export interface Direction { dx: number; dy: number }

/** Map a keyboard key to a movement direction, or null if not a movement key. */
export function keyToDirection(key: string): Direction | null {
  switch (key) {
    case 'ArrowUp': case 'w': case 'W': return { dx: 0, dy: -1 };
    case 'ArrowDown': case 's': case 'S': return { dx: 0, dy: 1 };
    case 'ArrowLeft': case 'a': case 'A': return { dx: -1, dy: 0 };
    case 'ArrowRight': case 'd': case 'D': return { dx: 1, dy: 0 };
    default: return null;
  }
}

/** Map a keyboard key to an action, or null. */
export function keyToAction(key: string): 'start' | 'reset' | null {
  switch (key) {
    case 'Enter': case ' ': return 'start';
    case 'r': case 'R': return 'reset';
    default: return null;
  }
}

/** Direction from a touch swipe delta, or null if below threshold. */
export function swipeToDirection(dx: number, dy: number, threshold = 24): Direction | null {
  const adx = Math.abs(dx);
  const ady = Math.abs(dy);
  if (Math.max(adx, ady) < threshold) return null;
  if (adx > ady) return { dx: dx > 0 ? 1 : -1, dy: 0 };
  return { dx: 0, dy: dy > 0 ? 1 : -1 };
}

interface KeyboardEventLike { key: string; preventDefault(): void; target?: unknown }
interface TouchLike { clientX: number; clientY: number }
interface TouchEventLike {
  touches: TouchLike[];
  changedTouches: TouchLike[];
  preventDefault(): void;
}

export class InputController {
  private target: Window | HTMLElement;
  private handlers: InputHandlers;
  private touchStart: { x: number; y: number } | null = null;
  private onKeyDown = (e: KeyboardEventLike) => this.handleKey(e);
  private onTouchStart = (e: TouchEventLike) => {
    const t = e.changedTouches[0];
    if (t) this.touchStart = { x: t.clientX, y: t.clientY };
  };
  private onTouchEnd = (e: TouchEventLike) => {
    if (!this.touchStart) return;
    const t = e.changedTouches[0];
    if (t) {
      const dir = swipeToDirection(t.clientX - this.touchStart.x, t.clientY - this.touchStart.y);
      if (dir) {
        e.preventDefault();
        this.handlers.move(dir.dx, dir.dy);
      }
    }
    this.touchStart = null;
  };

  constructor(target: Window | HTMLElement, handlers: InputHandlers) {
    this.target = target;
    this.handlers = handlers;
  }

  attach(): void {
    this.target.addEventListener('keydown', this.onKeyDown as unknown as EventListener);
    this.target.addEventListener('touchstart', this.onTouchStart as unknown as EventListener, { passive: true });
    this.target.addEventListener('touchend', this.onTouchEnd as unknown as EventListener);
  }

  detach(): void {
    this.target.removeEventListener('keydown', this.onKeyDown as unknown as EventListener);
    this.target.removeEventListener('touchstart', this.onTouchStart as unknown as EventListener);
    this.target.removeEventListener('touchend', this.onTouchEnd as unknown as EventListener);
    this.touchStart = null;
  }

  private handleKey(e: KeyboardEventLike): void {
    const t = e.target as { tagName?: string } | null | undefined;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
    const dir = keyToDirection(e.key);
    if (dir) {
      e.preventDefault();
      this.handlers.move(dir.dx, dir.dy);
      return;
    }
    const action = keyToAction(e.key);
    if (action === 'start') {
      e.preventDefault();
      this.handlers.start();
    } else if (action === 'reset') {
      e.preventDefault();
      this.handlers.reset();
    }
  }
}
