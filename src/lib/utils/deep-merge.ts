export type NdwuDeepPartial<T> = T extends (...args: never[]) => unknown ? T
  : T extends readonly unknown[] ? T
  : T extends object ? { [K in keyof T]?: NdwuDeepPartial<T[K]> | undefined }
  : T;

export type NdwuDeepRequired<T> = T extends (...args: never[]) => unknown ? T
  : T extends readonly unknown[] ? T
  : T extends object ? { [K in keyof T]-?: NdwuDeepRequired<Exclude<T[K], undefined>> }
  : Exclude<T, undefined>;

export function deepMerge<T extends object>(target: T, source: NoInfer<NdwuDeepPartial<T>>): T {
  const result = {...target};

  for (const key of Object.keys(source) as (keyof T)[]) {
    const srcVal = (source as Partial<T>)[key];
    const tgtVal = target[key];

    if (
      srcVal
      && typeof srcVal === 'object'
      && !Array.isArray(srcVal)
      && tgtVal
      && typeof tgtVal === 'object'
    ) {
      result[key] = deepMerge(tgtVal as object, srcVal as object) as T[keyof T];
    } else if (srcVal !== undefined) {
      result[key] = srcVal as T[keyof T];
    }
  }

  return result;
}
