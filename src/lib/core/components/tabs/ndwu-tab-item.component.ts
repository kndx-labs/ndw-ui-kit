import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {NdwuTranslationService} from '@ndw-ui-kit/core/l10n';
import {type NdwuIconName} from '../../../icon-names';
import {NDWU_SIZE, type NdwuSize} from '../../../shared.types';
import {NdwuIconComponent} from '../icon/ndwu-icon.component';
import {NdwuBadgeComponent, type NdwuBadgeTone} from '../badge/ndwu-badge.component';
import {type NdwuTabWidthMode} from './ndwu-tabs.types';

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[ndwu-tab-item]',
  templateUrl: './ndwu-tab-item.component.html',
  styleUrl: './ndwu-tab-item.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuIconComponent, NdwuBadgeComponent],
  host: {
    'type': 'button',
    '(mousedown)': 'onMousedown($event)',
    '[class]': 'hostClass()',
    '[attr.aria-selected]': 'selected()',
    '[attr.aria-disabled]': 'disabled() ? true : null',
    '[attr.role]': '"tab"',
    '[attr.tabindex]': 'isTabStop() && !disabled() ? 0 : -1',
    '[attr.aria-controls]': 'panelId()',
    '[attr.title]': 'localizedLabel()',
  },
})
export class NdwuTabItemComponent {
  private readonly translation = inject(NdwuTranslationService);

  public readonly label = input.required<string>();
  public readonly isTabStop = input(true);
  public readonly panelId = input<string | null>(null);
  public readonly selected = input(false);
  public readonly disabled = input(false);
  public readonly size = input<NdwuSize>(NDWU_SIZE.L);
  public readonly variant = input<'default' | 'bordered'>('default');
  public readonly icon = input<NdwuIconName | null>(null);
  public readonly badge = input<string | null>(null);
  public readonly badgeTone = input<NdwuBadgeTone>('blue');
  public readonly widthMode = input<NdwuTabWidthMode>('content');

  private readonly langChange = toSignal(this.translation.onLangChange$);

  protected readonly localizedLabel = computed(() => {
    this.langChange();

    const label = this.label();

    return label ? this.translation.instant(label) : '';
  });

  protected readonly hostClass = computed(() => {
    const classes = [
      'ndwu-tab-item',
      `ndwu-tab-item--size-${this.size()}`,
      `ndwu-tab-item--variant-${this.variant()}`,
    ];

    if (this.selected()) {
      classes.push('ndwu-tab-item--selected');
    }

    if (this.disabled()) {
      classes.push('ndwu-tab-item--disabled');
    }

    if (this.icon()) {
      classes.push('ndwu-tab-item--has-icon');
    }

    if (this.badge()) {
      classes.push('ndwu-tab-item--has-badge');
    }

    if (this.widthMode() === 'fixed') {
      classes.push('ndwu-tab-item--width-fixed');
    } else {
      classes.push('ndwu-tab-item--width-content');
    }

    return classes.join(' ');
  });

  protected readonly effectiveIcon = computed(() => this.icon());

  protected readonly effectiveBadgeTone = computed(() => {
    if (this.disabled()) {
      return 'gray';
    }

    return this.badgeTone();
  });

  protected readonly badgeSize = computed(() => {
    const size = this.size();

    const value = {
      [NDWU_SIZE.S]: NDWU_SIZE.S,
      [NDWU_SIZE.L]: NDWU_SIZE.S,
      [NDWU_SIZE.XL]: NDWU_SIZE.L,
      [NDWU_SIZE.XXL]: NDWU_SIZE.L,
    }[size];

    return value;
  });

  protected onMousedown(event: MouseEvent): void {
    if (this.disabled()) {
      event.preventDefault();
    }
  }
}
