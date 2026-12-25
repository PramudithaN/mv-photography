import { useEffect, useRef, useState, type ImgHTMLAttributes, type SyntheticEvent } from 'react';
import { isWebKitEngine } from '../../utils/browser';

const IS_WEBKIT = isWebKitEngine();

interface SmoothImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  wrapperClassName?: string;
  shimmerClassName?: string;
  priority?: boolean;
  /** Applied only while `!loaded` so unloaded landscape tiles still have shimmer height without leaving bars after load. */
  loadingMinHeightClass?: string;
}

/**
 * Renders an image with an editorial pulse placeholder, off-thread decode(),
 * and a smooth opacity fade-in once ready, preventing pop-in or scroll jank.
 * Cached images (`img.complete`) appear immediately with zero flicker.
 */
export function SmoothImage({
  src,
  alt = '',
  className = '',
  wrapperClassName = 'relative h-full w-full overflow-hidden',
  shimmerClassName = 'bg-[#161614]',
  priority = false,
  loadingMinHeightClass = '',
  loading = priority ? 'eager' : 'lazy',
  decoding = 'async',
  fetchPriority,
  onLoad,
  onError,
  ...rest
}: SmoothImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  const handleImageLoad = (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!IS_WEBKIT && typeof img.decode === 'function') {
      img
        .decode()
        .catch(() => undefined)
        .finally(() => setLoaded(true));
    } else {
      setLoaded(true);
    }
    onLoad?.(e);
  };

  return (
    <div className={`${wrapperClassName} ${!loaded && loadingMinHeightClass ? loadingMinHeightClass : ''}`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 animate-pulse ${shimmerClassName}`}
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={loading}
        decoding={decoding}
        fetchPriority={fetchPriority ?? (priority ? 'high' : 'auto')}
        onLoad={handleImageLoad}
        onError={(e) => {
          setLoaded(true);
          onError?.(e);
        }}
        className={`${className} transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
        {...rest}
      />
    </div>
  );
}
