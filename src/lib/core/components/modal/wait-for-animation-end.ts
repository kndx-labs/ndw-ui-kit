export function onAnimationEndOrFallback(
  element: HTMLElement,
  fallbackDurationMs: number,
  callback: () => void,
): () => void {
  let isDone = false;
  // eslint-disable-next-line prefer-const -- assigned after listener registration; cleanup closes over it
  let fallbackTimerId: ReturnType<typeof setTimeout> | undefined;
  const listener = new AbortController();

  const cleanup = (): void => {
    listener.abort();
    clearTimeout(fallbackTimerId);
  };

  const finish = (): void => {
    if (isDone) {
      return;
    }

    isDone = true;
    cleanup();
    callback();
  };

  element.addEventListener(
    'animationend',
    (event: AnimationEvent) => {
      if (event.target === element) {
        finish();
      }
    },
    {signal: listener.signal},
  );

  fallbackTimerId = setTimeout(finish, fallbackDurationMs);

  return cleanup;
}
