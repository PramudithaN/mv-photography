import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';

interface SmoothImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  wrapperClassName?: string;
  shimmerClassName?: string;
}

/**
 * Renders an image with a subtle editorial pulse placeholder and a smooth
 * opacity fade-in once decoded, preventing jarring pop-in or glitchy grid loads.
 * Cached images (`img.complete`) appear immediately with zero flicker.
 */
export function SmoothImage({
  src,
  alt = '',
  className = '',
  wrapperClassName = 'relative h-full w-full overflow-hidden',
  shimmerClassName = 'bg-[#181816]',
  loading = 'lazy',
  decoding = 'async',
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

  return (
    <div className={wrapperClassName}>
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
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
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
