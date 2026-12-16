import {ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal} from '@angular/core';
import {
  NdwuButtonComponent,
  NdwuFloatingLabelComponent,
  NdwuFormFieldComponent,
  type NdwuOption,
  NdwuSelectComponent,
} from '@ndw-ui-kit/core';

const OPTION_STEP = 3;
const MIN_OPTIONS = 1;
const MAX_OPTIONS = 15;
const AUTO_CHANGE_INTERVAL_MS = 1500;

@Component({
  selector: 'sb-select-dynamic-options',
  templateUrl: './select-dynamic-options.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuButtonComponent, NdwuFloatingLabelComponent, NdwuFormFieldComponent, NdwuSelectComponent],
})
export class SbSelectDynamicOptionsComponent {
  protected readonly count = signal(OPTION_STEP);
  protected readonly value = signal<string | number | null>(null);
  protected readonly autoChange = signal(false);
  protected readonly options = computed<NdwuOption[]>(() => {
    return Array.from({length: this.count()}, (_, index) => {
      return {
        value: `option-${index + 1}`,
        label: `Option ${index + 1}`,
      };
    });
  });

  private timerId: ReturnType<typeof setInterval> | null = null;
  private direction: 1 | -1 = 1;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopAutoChange());
  }

  protected addOptions(): void {
    this.count.update((count) => Math.min(MAX_OPTIONS, count + OPTION_STEP));
  }

  protected removeOptions(): void {
    this.count.update((count) => Math.max(MIN_OPTIONS, count - OPTION_STEP));

    if (!this.options().some((option) => option.value === this.value())) {
      this.value.set(null);
    }
  }

  protected toggleAutoChange(): void {
    if (this.timerId === null) {
      this.autoChange.set(true);
      this.timerId = setInterval(() => this.stepAutoChange(), AUTO_CHANGE_INTERVAL_MS);
    } else {
      this.stopAutoChange();
    }
  }

  private stepAutoChange(): void {
    if (this.count() >= MAX_OPTIONS) {
      this.direction = -1;
    } else if (this.count() <= MIN_OPTIONS) {
      this.direction = 1;
    }

    if (this.direction === 1) {
      this.addOptions();
    } else {
      this.removeOptions();
    }
  }

  private stopAutoChange(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }

    this.autoChange.set(false);
  }
}
