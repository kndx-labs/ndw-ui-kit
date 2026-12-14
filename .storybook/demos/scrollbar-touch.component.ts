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

@Component({
  selector: 'sb-scrollbar-touch',
  templateUrl: './scrollbar-touch.component.html',
  styleUrl: './scrollbar-touch.component.scss',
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
