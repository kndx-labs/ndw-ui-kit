import {Directive, type Provider, type TemplateRef, computed, inject, input} from '@angular/core';
import {uniqueId} from '@ndw-ui-kit/core/utils';
import {
  NDWU_POPOVER_CONTROLLER_FACTORY,
  NDWU_POPOVER_DEFAULT_CONTENT,
  NDWU_POPOVER_TRIGGER_DEFAULTS,
  NdwuPopoverTriggerDirective,
  ndwuCreatePopoverController,
} from '@ndw-ui-kit/core/popover';
import {NdwuPopoverComponent} from './ndwu-popover.component';
import type {NdwuPopoverAlign, NdwuPopoverButton, NdwuPopoverSide, NdwuPopoverState} from './ndwu-popover.types';
import {NDWU_POPOVER_STATE} from './ndwu-popover.tokens';

const DEFAULT_TRIGGERS = ['click'] as const;
const DEFAULT_POPOVER_CLASS = 'ndwu-popover';
const DEFAULT_POPOVER_SIDE = 'bottom' as const;
const DEFAULT_POPOVER_ALIGN = 'center' as const;

@Directive({
  selector: '[ndwuPopover]',
  host: {
    '[attr.aria-expanded]': 'ariaExpanded()',
    '[attr.aria-haspopup]': '"dialog"',
    '[attr.aria-controls]': 'popoverId',
  },
  hostDirectives: [
    {
      directive: NdwuPopoverTriggerDirective,
      inputs: [
        'showDelay',
        'hideDelay',
        'popoverClass',
        'popoverTrapFocus',
        'triggerOn',
      ],
    },
  ],
  providers: [
    {
      provide: NDWU_POPOVER_CONTROLLER_FACTORY,
      useValue: ndwuCreatePopoverController,
    },
    {
      provide: NDWU_POPOVER_TRIGGER_DEFAULTS,
      useValue: {
        triggerOn: DEFAULT_TRIGGERS,
        popoverClass: [DEFAULT_POPOVER_CLASS],
        popoverTrapFocus: true,
      },
    },
    {
      provide: NDWU_POPOVER_DEFAULT_CONTENT,
      useFactory: () => () => NdwuPopoverComponent,
    },
  ],
})
export class NdwuPopoverDirective {
  private readonly trigger = inject(NdwuPopoverTriggerDirective);
  private readonly state: NdwuPopoverState;

  protected readonly popoverId = uniqueId('ndwu-popover-');

  protected readonly ariaExpanded = computed(() => {
    return this.trigger.isOpen() ? 'true' : 'false';
  });

  public readonly ndwuPopover = input.required<TemplateRef<unknown> | string>();

  public readonly popoverTitle = input<string>('');
  public readonly popoverShowHeader = input<boolean>(false);
  public readonly popoverShowClose = input<boolean>(true);
  public readonly popoverCloseButtonAriaLabel = input<string>('Close');

  /** While open, pass a new array to update buttons; mutating an existing item is not observed. */
  public readonly popoverButtons = input<NdwuPopoverButton[]>([]);
  public readonly popoverSide = input<NdwuPopoverSide>(DEFAULT_POPOVER_SIDE);
  public readonly popoverAlign = input<NdwuPopoverAlign>(DEFAULT_POPOVER_ALIGN);

  public readonly showDelay = input<number>(0);
  public readonly hideDelay = input<number>(0);
  public readonly popoverClass = input<string | string[]>([DEFAULT_POPOVER_CLASS]);
  public readonly popoverTrapFocus = input<boolean>(true);
  public readonly triggerOn = input(DEFAULT_TRIGGERS as readonly string[]);

  constructor() {
    this.state = {
      id: this.popoverId,
      body: this.ndwuPopover,
      title: this.popoverTitle,
      showHeader: this.popoverShowHeader,
      showClose: this.popoverShowClose,
      closeAriaLabel: this.popoverCloseButtonAriaLabel,
      buttons: this.popoverButtons,
      close: () => this.trigger.close(),
    };

    this.trigger.registerOverlayConfig(() => {
      return {
        providers: this.getProviders(),
        controllerConfig: {
          popoverSide: this.popoverSide(),
          popoverAlign: this.popoverAlign(),
        },
      };
    });
  }

  public getProviders(): Provider[] {
    return [{provide: NDWU_POPOVER_STATE, useValue: this.state}];
  }
}
