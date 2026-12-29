import type {NdwuByteUnits} from '@ndw-ui-kit/core/utils';

export type ByteUnitKey = keyof NdwuByteUnits;

const BYTE_UNIT_KEYS: readonly ByteUnitKey[] = ['b', 'kb', 'mb', 'gb'];
const BYTE_BASE = 1024;

function getUnitIndex(bytes: number): number {
  if (bytes === 0) {
    return 0;
  }

  const index = Math.floor(Math.log(bytes) / Math.log(BYTE_BASE));

  return Math.min(index, BYTE_UNIT_KEYS.length - 1);
}

/**
 * Same scale as the library's `formatSize` (base 1024, up to GB; zero, negative and NaN → 0),
 * but the number is formatted for `lang` and the unit label comes from `unitLabel`.
 */
export function formatBytesForLocale(
  bytes: number,
  lang: string,
  unitLabel: (unit: ByteUnitKey) => string,
): string {
  const normalizedBytes = !bytes || bytes <= 0 ? 0 : bytes;
  const unitIndex = getUnitIndex(normalizedBytes);
  const value = normalizedBytes / BYTE_BASE ** unitIndex;
  const formattedValue = new Intl.NumberFormat(lang, {maximumFractionDigits: 1}).format(value);

  return `${formattedValue} ${unitLabel(BYTE_UNIT_KEYS[unitIndex] ?? 'b')}`;
}
