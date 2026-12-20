import { Globe } from 'lucide-react';

interface SocialIconProps {
  id: string;
  className?: string;
}

/** Renders a crisp monochrome SVG brand logo for supported social channels. */
export function SocialIcon({ id, className = 'h-3.5 w-3.5' }: SocialIconProps) {
  const key = id.toLowerCase();
  if (key.includes('facebook')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
        <path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.55c0-.93.26-1.56 1.59-1.56h1.7V4.12c-.29-.04-1.31-.12-2.48-.12-2.46 0-4.14 1.5-4.14 4.25v2.35H7.4v3.2h2.77V22h3.33Z" />
      </svg>
    );
  }
  if (key.includes('behance')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
        <path d="M9.6 11.4c.84-.41 1.33-1.18 1.33-2.22 0-1.95-1.45-2.98-3.83-2.98H2v11.6h5.34c2.47 0 4.13-1.17 4.13-3.36 0-1.4-.69-2.55-1.87-3.04Zm-5.13-3.2h2.36c1.05 0 1.66.44 1.66 1.29 0 .89-.64 1.31-1.66 1.31H4.47V8.2Zm2.51 7.62H4.47v-3.09h2.57c1.21 0 1.92.51 1.92 1.53 0 1.07-.75 1.56-1.98 1.56ZM14.64 7.77h4.92v1.3h-4.92v-1.3Zm2.49 2.02c-2.66 0-4.46 1.92-4.46 4.55 0 2.74 1.72 4.46 4.49 4.46 2.07 0 3.55-.96 4.13-2.69h-2.1c-.31.7-.99 1.07-1.94 1.07-1.26 0-2.09-.74-2.2-2.03h6.45c.05-.34.07-.67.07-.98 0-2.55-1.7-4.38-4.44-4.38Zm-2.16 3.71c.19-1.13.94-1.89 2.13-1.89 1.16 0 1.88.74 2.04 1.89h-4.17Z" />
      </svg>
    );
  }
  if (key.includes('pinterest')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
        <path d="M12.2 2C6.48 2 3 5.83 3 9.97c0 1.93.99 4.34 2.58 5.1.24.11.37.06.42-.16.04-.17.26-1.06.36-1.46.03-.13.02-.24-.09-.37-.53-.65-.95-1.83-.95-2.94 0-2.84 2.14-5.58 5.79-5.58 3.15 0 5.36 2.14 5.36 5.2 0 3.45-1.74 5.85-4.01 5.85-1.25 0-2.19-1.03-1.89-2.3.36-1.52 1.06-3.16 1.06-4.26 0-.98-.53-1.8-1.62-1.8-1.28 0-2.32 1.33-2.32 3.11 0 1.13.38 1.9.38 1.9l-1.55 6.56c-.46 1.95-.07 4.34-.04 4.58.02.14.19.18.27.07.11-.15 1.56-1.93 2.05-3.72.14-.51.79-3.06.79-3.06.39.74 1.53 1.4 2.75 1.4 3.62 0 6.08-3.3 6.08-7.72C20.5 5.45 17.07 2 12.2 2Z" />
      </svg>
    );
  }
  if (key.includes('instagram')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
        <circle cx="12" cy="12" r="4.2" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (key.includes('whatsapp')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
        <path d="M12.04 2C6.52 2 2.04 6.48 2.04 12c0 1.77.46 3.49 1.34 5.01L2 22l5.12-1.34A9.94 9.94 0 0 0 12.04 22c5.52 0 10-4.48 10-10S17.56 2 12.04 2Zm5.82 14.11c-.25.7-1.44 1.34-2 1.42-.51.08-1.15.11-1.86-.12-.43-.14-.98-.32-1.69-.63-2.98-1.29-4.92-4.29-5.07-4.49-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.25.6.84 2.06.92 2.21.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.13 1.01 2.09 1.32 2.39 1.47.3.15.47.12.64-.08.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.49.22.56.34.07.12.07.7-.18 1.4Z" />
      </svg>
    );
  }
  if (key.includes('youtube')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.2 31.2 0 0 0 24 12a31.2 31.2 0 0 0-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z" />
      </svg>
    );
  }
  if (key.includes('linkedin')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
      </svg>
    );
  }
  if (key === 'x' || key.includes('twitter')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }
  return <Globe className={className} aria-hidden="true" />;
}
