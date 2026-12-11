import {NgTemplateOutlet} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  TemplateRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {NdwuLocalizeHtmlPipe} from '@ndw-ui-kit/core/l10n';
import {NDWU_TOOLTIP_STATE} from './ndwu-tooltip.tokens';
import type {NdwuTooltipTemplateContext} from './ndwu-tooltip.types';

@Component({
  selector: 'ndwu-tooltip',
  templateUrl: './ndwu-tooltip.component.html',
  styleUrl: './ndwu-tooltip.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    NdwuLocalizeHtmlPipe,
  ],
})
export class NdwuTooltipComponent {
  protected readonly state = inject(NDWU_TOOLTIP_STATE);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly template = computed(() => {
    const content = this.state.content();

    return content instanceof TemplateRef ? content : null;
  });
  protected readonly templateContext = computed<NdwuTooltipTemplateContext>(() => {
    return {$implicit: this.state.context()};
  });

  private readonly tooltip = viewChild<ElementRef<HTMLElement>>('tooltip');
  private readonly contentBox = viewChild<ElementRef<HTMLElement>>('contentBox');

  protected readonly isMultiline = signal(false);

  constructor() {
    afterNextRender({read: () => this.observeTooltipResize()});
  }

  private measureIsMultiline(): boolean {
    const box = this.contentBox()?.nativeElement;

    if (!box) {
      return false;
    }

    // An inline element renders one line box per wrapped line, so more than one means it wrapped.
    if (!this.template()) {
      return box.getClientRects().length > 1;
    }

    // Template content may be block-level, so compare the box height against a single line instead.
    const lineHeight = parseFloat(getComputedStyle(box).lineHeight);

    return Number.isFinite(lineHeight) && box.offsetHeight > lineHeight * 1.5;
  }

  /**
   * Root size tracks content changes; measuring the inner box avoids feedback from multiline padding.
   */
  private observeTooltipResize(): void {
    const tooltip = this.tooltip()?.nativeElement;

    if (!tooltip) {
      return;
    }

    this.isMultiline.set(this.measureIsMultiline());

    const observer = new ResizeObserver(() => {
      this.isMultiline.set(this.measureIsMultiline());
    });

    observer.observe(tooltip);
    this.destroyRef.onDestroy(() => observer.disconnect());
  }
}
