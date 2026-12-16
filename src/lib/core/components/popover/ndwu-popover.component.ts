import {ChangeDetectionStrategy, Component, TemplateRef, computed, inject} from '@angular/core';
import {CommonModule} from '@angular/common';
import {NDWU_ICON_NAME} from '../../../icon-names';
import {NdwuIconButtonComponent} from '../button/icon-button/ndwu-icon-button.component';
import {NdwuButtonComponent} from '../button/button/ndwu-button.component';
import type {NdwuPopoverButton} from './ndwu-popover.types';
import {NDWU_POPOVER_STATE} from './ndwu-popover.tokens';

@Component({
  selector: 'ndwu-popover',
  templateUrl: './ndwu-popover.component.html',
  styleUrl: './ndwu-popover.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    NdwuButtonComponent,
    NdwuIconButtonComponent,
  ],
})
export class NdwuPopoverComponent {
  protected readonly ICON_NAME = NDWU_ICON_NAME;
  protected readonly state = inject(NDWU_POPOVER_STATE);

  protected readonly bodyString = computed(() => {
    const body = this.state.body();

    return typeof body === 'string' ? body : '';
  });

  protected readonly bodyTemplate = computed(() => {
    const body = this.state.body();

    return body instanceof TemplateRef ? body : null;
  });

  protected handleClose(): void {
    this.state.close();
  }

  protected handleButtonClick(button: NdwuPopoverButton): void {
    if (button.onClick) {
      button.onClick();
    }

    this.handleClose();
  }
}
