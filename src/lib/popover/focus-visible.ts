/** Returns whether `el` matches `:focus-visible`; engines without support fall back to `true`. */
export function isFocusVisible(el: Element): boolean {
  try {
    return el.matches(':focus-visible');
  } catch {
    return true;
  }
}
