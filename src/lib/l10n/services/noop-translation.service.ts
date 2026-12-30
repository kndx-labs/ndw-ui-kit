import {Injectable} from '@angular/core';
import {NEVER} from 'rxjs';
// Type-only import: `translation.service.ts` imports this file at runtime for its default factory.
import type {NdwuTranslationService} from './translation.service';

@Injectable()
export class NdwuNoopTranslationService implements NdwuTranslationService {
  public readonly onLangChange$ = NEVER;

  public instant(key: string, params?: Record<string, unknown>): string {
    if (!params) {
      return key;
    }

    return this.fill(key, params);
  }

  private fill(template: string, params: Record<string, unknown>): string {
    const values = params as Record<string, string | number | boolean | null | undefined>;

    return template.replace(/{{\s?([^{}\s]*)\s?}}/g, (match: string, name: string) => {
      const value = values[name];

      return value === null || value === undefined ? match : String(value);
    });
  }
}
