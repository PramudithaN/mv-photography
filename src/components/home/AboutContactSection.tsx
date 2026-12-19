import { useState, type FormEvent } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { SITE_INFO } from '../../data/site';
import { MININDU_PHOTOS } from '../../data/minindu';
import { SOUTHFRAME_PHOTOS } from '../../data/southframe';

export function AboutContactSection() {
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    phone: '',
    discipline: 'Brand Identity & UI/UX',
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
      id="about"
      className="bg-[#EFEEEB] px-6 py-24 text-[#0A0A0A] sm:px-10 lg:px-16 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Pamidor Editorial Bio Block with Tilted Snapshot */}
        <div className="border-b-[1.5px] border-[#CCC9C4] pb-20 lg:pb-28">
          <div className="mb-8 flex items-center justify-between">
            <span className="paren-label text-[#6B6862]">Practice &amp; Philosophy</span>
            <span className="font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
              Colombo · Galle
            </span>
          </div>

          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
            <div className="lg:col-span-9">
              <p className="text-[clamp(1.375rem,2.75vw,2.5rem)] font-medium leading-[1.2] tracking-[-0.02em] text-[#0A0A0A]">
                Working at the intersection of structured design and optical storytelling, Minindu
                Vithanage builds brand systems, digital interfaces, and commercial photography
                through <span className="text-[var(--accent-primary)]">Southframe</span> alongside
                quiet personal studies.
              </p>

              <p className="mt-8 max-w-2xl text-sm leading-relaxed text-[#6B6862] sm:text-base">
                {SITE_INFO.extendedBio}
              </p>
            </div>

            {/* Tilted Editorial Portrait Snapshot */}
            <div className="lg:col-span-3 lg:flex lg:justify-end">
              <div className="w-full max-w-[240px] -rotate-[5deg] bg-[#0D0D0B] shadow-[0_18px_40px_-12px_rgba(10,10,10,0.28)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:rotate-0">
                <img
                  src={MININDU_PHOTOS[3].src}
                  alt={MININDU_PHOTOS[3].alt}
                  loading="lazy"
                  className="aspect-square w-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Minimal 3-Column Capabilities Strip */}
          <div className="mt-16 grid grid-cols-1 gap-8 border-t-[1.5px] border-[#CCC9C4] pt-10 sm:grid-cols-3">
            {SITE_INFO.capabilities.map((cap) => (
              <div key={cap.index}>
                <span className="font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--accent-primary)]">
                  {cap.index}
                </span>
                <h3 className="mt-2 text-lg font-medium tracking-[-0.015em] text-[#0A0A0A]">
                  {cap.title}
                </h3>
                <ul className="mt-3 space-y-1.5 text-sm text-[#6B6862]">
                  {cap.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Pamidor Floating Dark Contact Card over Atmospheric Backdrop */}
        <div
          id="contact"
          className="relative mt-20 flex min-h-[720px] items-center justify-center overflow-hidden bg-[#181816] px-4 py-16 sm:px-8 lg:mt-28 lg:py-24"
        >
          {/* Subtle atmospheric photography backdrop */}
          <img
            src={SOUTHFRAME_PHOTOS[2].src}
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 grayscale"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0D0B]/70 via-[#0D0D0B]/30 to-[#0D0D0B]/50"
          />

          {/* Centered Floating Night Card (#0D0D0B, strict 0px geometry) */}
          <div
            data-cursor-invert="true"
            className="relative z-10 w-full max-w-[780px] bg-[#0D0D0B] px-6 py-10 text-white shadow-[0_24px_60px_-16px_rgba(0,0,0,0.65)] sm:px-12 sm:py-12"
          >
            <span className="paren-label text-[#9E9991]">Leave Your Details</span>

            <h2 className="mt-4 text-[clamp(2.25rem,5.2vw,4.25rem)] font-medium leading-[0.95] tracking-[-0.025em] uppercase text-white">
              Open the Frame<span className="text-[var(--accent-primary)]">.</span>
            </h2>

            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-[#BFBAB2]">
              <span>Or just write:</span>
              <a
                href={`mailto:${SITE_INFO.email}`}
                className="border-b border-white/30 pb-0.5 text-white transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
              >
                {SITE_INFO.email}
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                data-cursor="COPY"
                className="inline-flex items-center gap-1.5 border border-white/20 px-2.5 py-1 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-white/80 transition-colors hover:border-[var(--accent-primary)] hover:text-white"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-[var(--accent-primary)]" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" /> Copy
                  </>
                )}
              </button>
            </div>

            {submitted ? (
              <div className="mt-10 border-t border-white/15 pt-10">
                <span className="paren-label text-[var(--accent-primary)]">
                  Transmission Received
                </span>
                <h3 className="mt-3 text-2xl font-medium text-white sm:text-3xl">
                  Thank you, {formState.name || 'friend'}.
                </h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-[#BFBAB2]">
                  Your inquiry regarding <strong>{formState.discipline}</strong> has been logged.
                  Expect a reply usually the same day.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setFormState({
                      name: '',
                      email: '',
                      phone: '',
                      discipline: 'Brand Identity & UI/UX',
                      message: '',
                    });
                  }}
                  className="btn-pamidor-light mt-8"
                >
                  <span>Send Another Brief</span>
                  <ArrowRight className="pamidor-arrow h-4 w-4" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-10 space-y-7">
                <div className="grid grid-cols-1 gap-7 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#9E9991]"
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
                      className="mt-2 w-full border-b border-white/25 bg-transparent pb-2.5 text-base text-white placeholder:text-white/40 focus:border-white/75 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#9E9991]"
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
                      className="mt-2 w-full border-b border-white/25 bg-transparent pb-2.5 text-base text-white placeholder:text-white/40 focus:border-white/75 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-7 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#9E9991]"
                    >
                      Phone (Optional)
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={formState.phone}
                      onChange={(e) => setFormState((s) => ({ ...s, phone: e.target.value }))}
                      placeholder="+94 76 000 0000"
                      className="mt-2 w-full border-b border-white/25 bg-transparent pb-2.5 text-base text-white placeholder:text-white/40 focus:border-white/75 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-discipline"
                      className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#9E9991]"
                    >
                      Reason
                    </label>
                    <select
                      id="contact-discipline"
                      value={formState.discipline}
                      onChange={(e) => setFormState((s) => ({ ...s, discipline: e.target.value }))}
                      className="mt-2 w-full border-b border-white/25 bg-[#0D0D0B] pb-2.5 text-base text-white focus:border-white/75 focus:outline-none"
                    >
                      <option value="Brand Identity & UI/UX">Design: Brand Identity &amp; UI/UX</option>
                      <option value="Southframe Commercial Shoot">
                        Southframe: Commercial &amp; Events
                      </option>
                      <option value="Minindu Vithanage Photography">
                        Personal: Editorial &amp; Portrait
                      </option>
                      <option value="Combined Direction">
                        Combined: Design + Photography
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#9E9991]"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={3}
                    value={formState.message}
                    onChange={(e) => setFormState((s) => ({ ...s, message: e.target.value }))}
                    placeholder="Tell me about your timeline, goals, or location..."
                    className="mt-2 w-full resize-none border-b border-white/25 bg-transparent pb-2.5 text-base text-white placeholder:text-white/40 focus:border-white/75 focus:outline-none"
                  />
                </div>

                <div className="flex flex-col items-start justify-between gap-4 pt-2 sm:flex-row sm:items-center">
                  <button type="submit" className="btn-pamidor-light" data-cursor="SEND">
                    <span>Send Details</span>
                    <ArrowRight className="pamidor-arrow h-4 w-4" />
                  </button>
                  <p className="text-xs text-[#9E9991]">
                    No spam. A real reply, usually the same day.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
