import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  Signal,
  ViewEncapsulation,
  computed,
  inject,
  signal,
} from '@angular/core';
import {NdwuScrollbarComponent} from '@ndw-ui-kit/core';

const ROW_COUNT = 20;
const DEFAULT_TOUCH_TARGET_PX = 44;
const DEFAULT_HIDE_DELAY_MS = 1000;

export const SCROLLBAR_TOUCH_TEMPLATE = `<section class="sb-scrollbar-touch__section">
  <h4>This device</h4>
  <dl class="sb-scrollbar-touch__env">
    <dt>Primary pointer</dt>
    <dd>
      <code>{{ isCoarsePrimary() ? 'coarse' : 'fine' }}</code>
      {{ isCoarsePrimary() ? '— auto-hide applies when ndwuScrollbarAutoHide is on' : '— auto-hide has no effect' }}
    </dd>
    <dt>Any fine pointer</dt>
    <dd><code>{{ hasAnyFinePointer() ? 'yes' : 'no' }}</code></dd>
    <dt>Hover</dt>
    <dd><code>{{ canHover() ? 'yes' : 'no' }}</code></dd>
    <dt>Last pointer in this demo</dt>
    <dd><code>{{ lastPointerType() }}</code></dd>
  </dl>
  <p class="sb-scrollbar-touch__note">
    The touch target (44px by default) follows the last pointer pressed inside the scroll box: it is on after a touch
    or pen press and off after a mouse press, when track clicks work. Auto-hide follows the primary pointer. The
    controls below set the touch target size and the hide delay for both boxes. Check on a real phone or tablet:
    Storybook's Viewport toolbar only resizes the canvas and produces no touches.
  </p>
</section>

<section class="sb-scrollbar-touch__section">
  <h4>Try it</h4>
  <div class="sb-scrollbar-touch__controls">
    <label>
      <input type="checkbox" [checked]="isTargetHighlighted()" (change)="toggleTargetHighlight()" />
      Highlight touch target
    </label>
    <label>
      <input type="checkbox" [checked]="isAutoHide()" (change)="toggleAutoHide()" />
      <code>ndwuScrollbarAutoHide</code>
    </label>
    <label>
      Touch target (px)
      <input
        type="number"
        min="32"
        max="80"
        step="4"
        [value]="touchTargetSizePx() ?? defaultTouchTargetPx"
        (input)="updateTouchTargetSize($event)"
      />
    </label>
    <label>
      Hide delay (ms)
      <input type="number" min="0" max="5000" step="100" [value]="hideDelayMs()" (input)="updateHideDelay($event)" />
    </label>
  </div>

  <ol class="sb-scrollbar-touch__steps">
    <li>
      Swipe the list. With <b>Highlight touch target</b> on, a tinted strip appears around the thumb and disappears
      about a second after scrolling stops.
    </li>
    <li>Swipe again and, while the strip is visible, drag the thumb. The list follows the finger and the thumb gets wider.</li>
    <li>
      Wait for the strip to disappear, then tap a <b>Ping</b> button at the right edge. <i>Last tap</i> must update:
      the scrollbar does not take taps at rest.
    </li>
    <li>
      Turn on <code>ndwuScrollbarAutoHide</code>. The scrollbar is hidden until you scroll. On a touch screen, rows get
      wider by the freed gutter.
    </li>
  </ol>

  <p class="sb-scrollbar-touch__status" aria-live="polite">
    Last tap: <b>{{ lastTap() }}</b> · taps: {{ tapCount() }}
  </p>

  <div
    class="sb-scrollbar-touch__phone"
    ndwuScrollbar
    ndwuScrollbarAxis="y"
    [ndwuScrollbarAutoHide]="isAutoHide()"
    [ndwuScrollbarTouchTargetSize]="touchTargetSize()"
    [ndwuScrollbarHideDelay]="hideDelayMs()"
    tabindex="0"
  >
    @for (row of rows; track row.id) {
      <div class="sb-scrollbar-touch__row">
        <span>Device {{ row.id }}</span>
        <button type="button" [attr.aria-label]="'Ping ' + row.id" (click)="registerTap('Ping ' + row.id)">Ping</button>
      </div>
    }
  </div>
</section>

<section class="sb-scrollbar-touch__section">
  <h4>Both axes · XL</h4>
  <p class="sb-scrollbar-touch__note">
    Same checks for the horizontal thumb. Scroll right to reach the trailing buttons next to the vertical
    track. Resize the box horizontally to change the overflow.
  </p>
  <div
    class="sb-scrollbar-touch__both"
    ndwuScrollbar
    ndwuScrollbarSize="XL"
    [ndwuScrollbarAutoHide]="isAutoHide()"
    [ndwuScrollbarTouchTargetSize]="touchTargetSize()"
    [ndwuScrollbarHideDelay]="hideDelayMs()"
    tabindex="0"
  >
    @for (row of rows; track row.id) {
      <div class="sb-scrollbar-touch__row sb-scrollbar-touch__row--wide">
        <span>Wide row {{ row.id }}</span>
        <button type="button" [attr.aria-label]="'Ping wide row ' + row.id" (click)="registerTap('Wide ' + row.id)">Ping</button>
      </div>
    }
  </div>
</section>`;

@Component({
  selector: 'sb-scrollbar-touch',
  template: SCROLLBAR_TOUCH_TEMPLATE,
  styles: `
    .sb-scrollbar-touch {
      display: block;
      color: var(--ndwu-color-gray-100);
    }

    .sb-scrollbar-touch__section {
      margin-bottom: 32px;
    }

    .sb-scrollbar-touch__note,
    .sb-scrollbar-touch__steps {
      margin: 0 0 12px;
      line-height: 1.5;
    }

    .sb-scrollbar-touch__steps {
      padding-left: 20px;
    }

    .sb-scrollbar-touch__env {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: 4px 12px;
      margin: 0 0 12px;
    }

    .sb-scrollbar-touch__env dd {
      margin: 0;
    }

    .sb-scrollbar-touch__controls {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 16px;
      margin-bottom: 12px;
    }

    .sb-scrollbar-touch__controls label {
      display: flex;
      gap: 8px;
      align-items: center;
      min-height: 44px;
    }

    .sb-scrollbar-touch__status {
      margin: 0 0 8px;
    }

    .sb-scrollbar-touch__phone,
    .sb-scrollbar-touch__both {
      box-sizing: border-box;
      max-width: 100%;
      height: 280px;
      border: 1px solid var(--ndwu-color-gray-30);
    }

    .sb-scrollbar-touch__phone {
      width: min(100%, 360px);
    }

    .sb-scrollbar-touch__both {
      width: min(100%, 480px);
      min-width: 240px;
      resize: horizontal;
    }

    .sb-scrollbar-touch__row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-sizing: border-box;
      width: 100%;
      min-height: 48px;
      padding: 4px 0 4px 12px;
      border-bottom: 1px solid var(--ndwu-color-gray-30);
    }

    .sb-scrollbar-touch__row button {
      min-height: 40px;
    }

    .sb-scrollbar-touch__row--wide {
      width: 680px;
    }

    .sb-scrollbar-touch--show-target .ndwu-scrollbar--touch.ndwu-scrollbar--active .ndwu-scrollbar__thumb::before {
      background: color-mix(in srgb, var(--ndwu-color-brand-50) 20%, transparent);
      outline: 1px dashed var(--ndwu-color-brand-50);
      outline-offset: -1px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NdwuScrollbarComponent],
  host: {
    'class': 'sb-scrollbar-touch',
    '[class.sb-scrollbar-touch--show-target]': 'isTargetHighlighted()',
  },
})
export class SbScrollbarTouchComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly hostEl: HTMLElement = inject(ElementRef).nativeElement;
  private readonly win = inject(DOCUMENT).defaultView;

  protected readonly isCoarsePrimary = this.watchMedia('(pointer: coarse)');
  protected readonly hasAnyFinePointer = this.watchMedia('(any-pointer: fine)');
  protected readonly canHover = this.watchMedia('(hover: hover)');
  protected readonly lastPointerType = signal('none yet');

  protected readonly isTargetHighlighted = signal(true);
  protected readonly isAutoHide = signal(false);
  protected readonly touchTargetSizePx = signal<number | null>(null);
  protected readonly touchTargetSize = computed(() => {
    const px = this.touchTargetSizePx();

    return px === null ? undefined : `${px}px`;
  });
  protected readonly defaultTouchTargetPx = DEFAULT_TOUCH_TARGET_PX;
  protected readonly hideDelayMs = signal(DEFAULT_HIDE_DELAY_MS);
  protected readonly lastTap = signal('none yet');
  protected readonly tapCount = signal(0);

  protected readonly rows = Array.from({length: ROW_COUNT}, (_, index) => ({id: index + 1}));

  constructor() {
    const onPointerDown = (event: PointerEvent): void => {
      this.lastPointerType.set(event.pointerType || 'unknown');
    };

    this.hostEl.addEventListener('pointerdown', onPointerDown, {capture: true});
    this.destroyRef.onDestroy(() => {
      this.hostEl.removeEventListener('pointerdown', onPointerDown, {capture: true});
    });
  }

  protected toggleTargetHighlight(): void {
    this.isTargetHighlighted.update((isHighlighted) => !isHighlighted);
  }

  protected toggleAutoHide(): void {
    this.isAutoHide.update((isAutoHide) => !isAutoHide);
  }

  protected updateTouchTargetSize(event: Event): void {
    const value = (event.target as HTMLInputElement).valueAsNumber;

    if (Number.isFinite(value)) {
      this.touchTargetSizePx.set(value);
    }
  }

  protected updateHideDelay(event: Event): void {
    const value = (event.target as HTMLInputElement).valueAsNumber;

    if (Number.isFinite(value)) {
      this.hideDelayMs.set(value);
    }
  }

  protected registerTap(label: string): void {
    this.lastTap.set(label);
    this.tapCount.update((count) => count + 1);
  }

  private watchMedia(query: string): Signal<boolean> {
    const mediaQuery = this.win?.matchMedia?.(query);
    const matches = signal(mediaQuery?.matches ?? false);

    if (!mediaQuery) {
      return matches.asReadonly();
    }

    const onChange = (event: MediaQueryListEvent): void => {
      matches.set(event.matches);
    };

    mediaQuery.addEventListener('change', onChange);
    this.destroyRef.onDestroy(() => {
      mediaQuery.removeEventListener('change', onChange);
    });

    return matches.asReadonly();
  }
}
