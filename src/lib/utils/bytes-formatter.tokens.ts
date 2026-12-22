import {InjectionToken} from '@angular/core';
import {formatSize} from './bytes.utils';

export type NdwuBytesFormatter = (bytes: number) => string;

/**
 * Formats raw bytes unchanged, including zero, negative values and NaN.
 * Called again on every NdwuTranslationService.onLangChange$ emission; read
 * the current language at call time instead of capturing it in the factory.
 * Should be used to format any byte quantity shown by the library.
 */
export const NDWU_BYTES_FORMATTER = new InjectionToken<NdwuBytesFormatter>(
  'NdwuBytesFormatter',
  {factory: () => (bytes: number) => formatSize(bytes)},
);
