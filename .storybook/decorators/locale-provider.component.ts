import {ChangeDetectionStrategy, Component, effect, inject, input, untracked} from '@angular/core';
import {TranslateService} from '@ngx-translate/core';
import {SbLocale} from '../providers';

@Component({
  selector: 'sb-locale-provider',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
})
export class SbLocaleProviderComponent {
  public readonly sbToolbarLocale = input.required<SbLocale>();

  private readonly translate = inject(TranslateService);

  constructor() {
    effect(() => {
      const locale = this.sbToolbarLocale();

      untracked(() => this.translate.use(locale));
    });
  }
}
