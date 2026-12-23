export interface NdwuByteUnits {
  b: string;
  kb: string;
  mb: string;
  gb: string;
}

const DEFAULT_BYTE_UNITS: NdwuByteUnits = {b: 'B', kb: 'KB', mb: 'MB', gb: 'GB'};

export function formatSize(bytes: number, units: NdwuByteUnits = DEFAULT_BYTE_UNITS): string {
  if (!bytes || bytes <= 0) {
    return `0 ${units.b}`;
  }

  const k = 1024;
  const sizes = [units.b, units.kb, units.mb, units.gb];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
