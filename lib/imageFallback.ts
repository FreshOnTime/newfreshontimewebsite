/**
 * A server-rendered image can fail before React attaches onError, leaving the
 * browser's broken-image icon in place. Check the settled state on mount too.
 */
export function failedBeforeHydration(image: HTMLImageElement | null) {
  return !!image && image.complete && image.naturalWidth === 0;
}
