import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Check, Copy, Send } from 'lucide-react';
import { SITE_INFO } from '../../data/site';
import { SOUTHFRAME_PHOTOS } from '../../data/southframe';
import { MININDU_PHOTOS } from '../../data/minindu';
import { SocialIcon } from '../ui/SocialIcon';

function CircularStamp() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className="h-20 w-20 animate-[spin_22s_linear_infinite] text-[var(--text-primary)]"
    >
      <defs>
        <path
          id="stampCircle"
          d="M 50, 50 m -34, 0 a 34,34 0 1,1 68,0 a 34,34 0 1,1 -68,0"
        />
      </defs>
      <text
        fill="currentColor"
        fontSize="8.6"
        fontFamily="var(--font-mono)"
        letterSpacing="2.4"
      >
        <textPath href="#stampCircle">
          CREATIVE · STORIES · MININDU · STUDIO ·
        </textPath>
      </text>
    </svg>
  );
}

export function AboutContactSection() {
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    discipline: 'Design System & Identity',
    message: '',
  });

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SITE_INFO.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback if clipboard blocked
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <section
      id="contact"
      className="relative bg-[var(--bg-primary)] px-5 py-24 sm:px-8 sm:py-32 lg:px-12"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Practice & Philosophy Floating Editorial Card */}
        <div className="border-b border-[var(--border-subtle)] pb-20">
          <div className="bg-[#fafaf8] p-7 text-[#141417] shadow-[0_20px_50px_rgba(20,20,23,0.08)] sm:p-12">
            <div className="flex items-center justify-between font-sans text-[11px] text-[#4c4a46]">
              <span>Practice &amp; Philosophy</span>
              <span>Page 01/03</span>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              <div className="sm:col-span-5">
                <h2 className="font-display text-3xl font-bold uppercase leading-[1.06] tracking-tight text-[#141417] sm:text-4xl">
                  CRAFTED IN
                  <span className="block">CHARCOAL</span>
                  <span className="block text-[var(--accent-primary)]">&amp; LIGHT.</span>
                </h2>
                <div className="mt-6 inline-flex flex-col text-[var(--text-primary)]">
                  <span className="font-serif text-lg tracking-[0.06em] uppercase sm:text-xl">
                    Minindu Vithanage
                  </span>
                  <span className="font-serif text-[9px] tracking-[0.46em] uppercase text-[var(--text-secondary)] sm:text-[10px]">
                    Photography
                  </span>
                </div>
              </div>

              <div className="space-y-4 text-xs leading-relaxed text-[#4c4a46] sm:col-span-7 sm:text-right sm:text-sm">
                <p>{SITE_INFO.bio}</p>
                <p>{SITE_INFO.extendedBio}</p>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 border-t border-black/10 pt-8 sm:grid-cols-3">
              {SITE_INFO.capabilities.map((cap) => (
                <div key={cap.index} className="border border-black/10 bg-white/80 p-5">
                  <span className="font-mono text-[10px] tracking-[0.22em] text-[var(--accent-primary)]">
                    {cap.index}
                  </span>
                  <h3 className="mt-1.5 font-display text-base font-semibold text-[#141417]">
                    {cap.title}
                  </h3>
                  <ul className="mt-3 space-y-1.5 text-xs text-[#4c4a46]">
                    {cap.items.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <span className="h-1 w-1 rounded-full bg-[var(--accent-primary)]" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="mt-8 text-center font-sans text-[11px] text-[#4c4a46]">
              @minindu01
            </div>
          </div>
        </div>

        {/* Direct Inquiry & Contact (Editorial Mosaic + Split-Block Typography matching reference) */}
        <div className="mt-20">
          {/* Top Micro Labels */}
          <div className="flex items-center gap-8 font-mono text-[10px] tracking-[0.22em] uppercase text-[var(--text-secondary)]">
            <span>DESIGN</span>
            <span>SOUTHFRAME</span>
            <span>PHOTOGRAPHY</span>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
            {/* LEFT COLUMN: Editorial Heading, Circular Stamp, Studio Mosaic & Split Title */}
            <div className="lg:col-span-5">
              <div className="relative inline-block pl-4 pt-2">
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-0 h-16 w-12 bg-[var(--accent-primary)]/20"
                />
                <h3 className="relative font-display text-3xl font-bold uppercase leading-[1.05] tracking-[0.04em] text-[#141417] sm:text-4xl">
                  START A
                  <span className="block">COMMISSION</span>
                </h3>
              </div>

              {/* Staggered Mini Studio Mosaic with Circular Stamp */}
              <div className="relative mt-10 grid grid-cols-12 items-start gap-3">
                <div className="relative col-span-7 overflow-hidden bg-[#16161a]">
                  <img
                    src={MININDU_PHOTOS[3].src}
                    alt={MININDU_PHOTOS[3].alt}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <span className="absolute bottom-2 right-2 bg-black/55 px-2 py-0.5 font-mono text-[9px] text-white backdrop-blur-sm">
                    Colombo, LK
                  </span>
                </div>

                <div className="relative col-span-5 mt-5 overflow-hidden bg-[#16161a]">
                  <img
                    src={SOUTHFRAME_PHOTOS[2].src}
                    alt={SOUTHFRAME_PHOTOS[2].alt}
                    loading="lazy"
                    className="aspect-[4/5] w-full object-cover"
                  />
                  <span className="absolute bottom-2 left-2 bg-black/55 px-2 py-0.5 font-mono text-[9px] text-white backdrop-blur-sm">
                    Southframe
                  </span>
                </div>

                {/* Circular Stamp overlapping corner */}
                <div className="pointer-events-none absolute -right-4 -top-10 z-10 hidden sm:block">
                  <CircularStamp />
                </div>
              </div>

              {/* Split-Block Display Word (matching PERJALA[NAN]) */}
              <div className="mt-10">
                <div className="inline-flex items-stretch font-display text-2xl font-bold tracking-[0.06em] uppercase sm:text-4xl sm:tracking-[0.08em]">
                  <span className="py-1 text-[#7a7670]">COMM</span>
                  <span className="bg-[var(--accent-primary)] px-2.5 py-1 text-white">
                    ISSION
                  </span>
                </div>
                <p className="mt-4 max-w-sm text-xs leading-relaxed text-[var(--text-secondary)]">
                  Available for brand identity systems, Southframe commercial campaigns, and
                  personal editorial shoots worldwide.
                </p>
              </div>

              {/* Direct Email Copy Box */}
              <div className="mt-6 border border-[var(--border-medium)] bg-[#fafaf8] p-4">
                <div className="font-mono text-[9px] tracking-[0.2em] uppercase text-[var(--text-muted)]">
                  Direct Email
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
                  <a
                    href={`mailto:${SITE_INFO.email}`}
                    className="min-w-0 break-all font-mono text-xs text-[var(--text-primary)] transition-colors hover:text-[var(--accent-bright)] sm:text-sm"
                  >
                    {SITE_INFO.email}
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    data-cursor="COPY"
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 border border-[var(--border-subtle)] bg-white px-3.5 py-2 font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-bright)] hover:text-[var(--text-primary)]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3 text-[var(--accent-bright)]" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Social Channels */}
              <div className="mt-4">
                <div className="font-mono text-[9px] tracking-[0.2em] uppercase text-[var(--text-muted)]">
                  Socials
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {SITE_INFO.socials.map((social) => (
                    <a
                      key={social.id}
                      href={social.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-medium)] bg-[#fafaf8] px-3.5 py-2 font-mono text-[10px] tracking-[0.14em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
                    >
                      <SocialIcon id={social.id} className="h-3.5 w-3.5 shrink-0" />
                      <span>{social.label}</span>
                      <ArrowUpRight className="h-3 w-3 opacity-70" />
                    </a>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-6 font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
                <span>#DESIGN</span>
                <span>#SOUTHFRAME</span>
                <span>#MININDU</span>
              </div>
            </div>

            {/* RIGHT COLUMN: Inquiry Brief Form */}
            <div className="lg:col-span-7">
              {submitted ? (
                <div className="flex h-full min-h-[380px] flex-col items-start justify-center border border-[var(--accent-primary)] bg-[var(--accent-tint)] p-8">
                  <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--accent-bright)]">
                    TRANSMISSION RECEIVED
                  </span>
                  <h4 className="mt-3 font-display text-2xl font-medium text-[var(--text-primary)]">
                    Thank you, {formState.name || 'friend'}.
                  </h4>
                  <p className="mt-2 max-w-md text-sm text-[var(--text-secondary)]">
                    Your inquiry regarding <strong>{formState.discipline}</strong> has been logged.
                    Minindu responds to all briefs within 24-48 hours.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setFormState({
                        name: '',
                        email: '',
                        discipline: 'Design System & Identity',
                        message: '',
                      });
                    }}
                    className="mt-6 border border-[var(--border-strong)] px-4 py-2 font-mono text-[11px] tracking-[0.18em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--accent-bright)]"
                  >
                    Send Another Brief
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="space-y-5 border border-[var(--border-subtle)] bg-[#fafaf8] p-6 shadow-[0_20px_50px_rgba(20,20,23,0.06)] sm:p-9"
                >
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--text-muted)]"
                      >
                        Name
                      </label>
                      <input
                        id="contact-name"
                        required
                        type="text"
                        value={formState.name}
                        onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                        placeholder="Your name or studio"
                        className="mt-2 w-full border border-[var(--border-subtle)] bg-white px-4 py-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-bright)] focus:outline-none sm:text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--text-muted)]"
                      >
                        Email
                      </label>
                      <input
                        id="contact-email"
                        required
                        type="email"
                        value={formState.email}
                        onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                        placeholder="you@domain.com"
                        className="mt-2 w-full border border-[var(--border-subtle)] bg-white px-4 py-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-bright)] focus:outline-none sm:text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-discipline"
                      className="block font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--text-muted)]"
                    >
                      Division &amp; Scope
                    </label>
                    <select
                      id="contact-discipline"
                      value={formState.discipline}
                      onChange={(e) => setFormState((s) => ({ ...s, discipline: e.target.value }))}
                      className="mt-2 w-full border border-[var(--border-subtle)] bg-white px-4 py-3 text-base text-[var(--text-primary)] focus:border-[var(--accent-bright)] focus:outline-none sm:text-sm"
                    >
                      <option value="Design System & Identity">Design: Brand Identity &amp; UI/UX</option>
                      <option value="Southframe Commercial Shoot">
                        Southframe: Commercial, Event &amp; Architecture
                      </option>
                      <option value="Minindu Vithanage Photography">
                        Minindu Vithanage Photography: Editorial &amp; Portrait
                      </option>
                      <option value="Full Creative Direction">
                        Combined: Design + Photography Direction
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--text-muted)]"
                    >
                      Project Brief
                    </label>
                    <textarea
                      id="contact-message"
                      required
                      rows={5}
                      value={formState.message}
                      onChange={(e) => setFormState((s) => ({ ...s, message: e.target.value }))}
                      placeholder="Tell us about your timeline, goals, or location..."
                      className="mt-2 w-full resize-none border border-[var(--border-subtle)] bg-white px-4 py-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-bright)] focus:outline-none sm:text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    data-cursor="SEND"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-3 border border-[var(--accent-bright)] bg-[var(--accent-primary)] px-6 py-3.5 font-mono text-xs tracking-[0.2em] uppercase text-white transition-all duration-300 hover:bg-[var(--accent-bright)] sm:w-auto"
                  >
                    Dispatch Brief
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
