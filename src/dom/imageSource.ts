/** Tracks responsive image loading, attempts a fallback on failure, and updates placeholder and status elements. */

export function bindImageSource(image: HTMLImageElement, status: HTMLElement, placeholder?: HTMLImageElement, progress?: HTMLProgressElement) {
  let source: string | undefined, fallback: string | undefined, pending = false;
  let srcSet: string | undefined, sizes: string | undefined;
  function finish(failed: boolean) {
    pending = false;
    if (placeholder) placeholder.hidden = true;
    if (progress) progress.hidden = true;
    image.hidden = failed;
    status.hidden = !failed;
  }
  image.onload = () => finish(false);
  image.onerror = () => {
    if (fallback && (image.hasAttribute('srcset') || image.getAttribute('src') !== fallback)) {
      image.removeAttribute('srcset');
      image.src = fallback;
    } else finish(true);
  };
  return (src: string, alt: string, fallbackSrc?: string, responsive?: { srcSet?: string; sizes?: string }) => {
    if (image.getAttribute('alt') !== alt) image.alt = alt;
    if (source !== src || fallback !== fallbackSrc || srcSet !== responsive?.srcSet || sizes !== responsive?.sizes) {
      source = src;
      fallback = fallbackSrc;
      srcSet = responsive?.srcSet;
      sizes = responsive?.sizes;
      pending = true;
      image.hidden = false;
      status.hidden = true;
      if (sizes) image.sizes = sizes;
      else image.removeAttribute('sizes');
      if (srcSet) image.srcset = srcSet;
      else image.removeAttribute('srcset');
      image.src = src;
    }
    if (placeholder) placeholder.hidden = !pending || !placeholder.hasAttribute('src');
    if (progress) progress.hidden = !pending || !progress.hasAttribute('data-enabled');
  };
}
