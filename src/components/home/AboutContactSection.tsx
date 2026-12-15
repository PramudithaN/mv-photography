import { useState, type FormEvent } from 'react';
import { Check, Copy, Send } from 'lucide-react';
import { SITE_INFO } from '../../data/site';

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
        {/* Capabilities & Editorial Bio */}
        <div className="grid grid-cols-1 gap-12 border-b border-[var(--border-subtle)] pb-20 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.26em] uppercase text-[var(--accent-bright)]">
              <span>03 // PRACTICE &amp; PHILOSOPHY</span>
              <span className="h-px w-8 bg-[var(--accent-primary)]" />
            </div>
            <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Crafted in charcoal, tension &amp;{' '}
              <span className="font-serif font-light italic text-[var(--text-secondary)]">
                measured light.
              </span>
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {SITE_INFO.bio}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-[var(--text-muted)]">
              {SITE_INFO.extendedBio}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 lg:col-span-7">
            {SITE_INFO.capabilities.map((cap) => (
              <div
                key={cap.index}
                className="border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6"
              >
                <span className="font-mono text-[10px] tracking-[0.22em] text-[var(--accent-bright)]">
                  {cap.index}
                </span>
                <h3 className="mt-2 font-display text-lg font-medium text-[var(--text-primary)]">
                  {cap.title}
                </h3>
                <ul className="mt-4 space-y-2 text-xs text-[var(--text-secondary)]">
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
        </div>

        {/* Direct Inquiry & Contact */}
        <div className="mt-20 grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="font-mono text-[10px] tracking-[0.26em] uppercase text-[var(--accent-bright)]">
              DIRECT INQUIRY
            </span>
            <h3 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Start a commission or visual campaign.
            </h3>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
              Available for brand design commissions, Southframe commercial bookings, and personal
              editorial assignments worldwide.
            </p>

            <div className="mt-8 border border-[var(--border-medium)] bg-[var(--bg-elevated)] p-5">
              <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--text-muted)]">
                Direct Email
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <a
                  href={`mailto:${SITE_INFO.email}`}
                  className="font-mono text-sm text-[var(--text-primary)] transition-colors hover:text-[var(--accent-bright)]"
                >
                  {SITE_INFO.email}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  data-cursor="COPY"
                  className="inline-flex items-center gap-1.5 border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-bright)] hover:text-[var(--text-primary)]"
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
          </div>

          <div className="lg:col-span-7">
            {submitted ? (
              <div className="flex h-full min-h-[320px] flex-col items-start justify-center border border-[var(--accent-primary)] bg-[var(--accent-tint)] p-8">
                <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--accent-bright)]">
                  TRANSMISSION RECEIVED
                </span>
                <h4 className="mt-3 font-display text-2xl font-medium text-[var(--text-primary)]">
                  Thank you, {formState.name || 'friend'}.
                </h4>
                <p className="mt-2 max-w-md text-sm text-[var(--text-secondary)]">
                  Your inquiry regarding <strong>{formState.discipline}</strong> has been logged.
                  Minindu responds to all briefs within 24–48 hours.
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
                className="space-y-5 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-8"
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
                      className="mt-2 w-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-bright)] focus:outline-none"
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
                      className="mt-2 w-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-bright)] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-discipline"
                    className="block font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--text-muted)]"
                  >
                    Division / Scope
                  </label>
                  <select
                    id="contact-discipline"
                    value={formState.discipline}
                    onChange={(e) => setFormState((s) => ({ ...s, discipline: e.target.value }))}
                    className="mt-2 w-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent-bright)] focus:outline-none"
                  >
                    <option value="Design System & Identity">Design — Brand Identity / UI/UX</option>
                    <option value="Southframe Commercial Shoot">
                      Southframe — Commercial / Event / Architecture
                    </option>
                    <option value="Minindu Vithanage Photography">
                      Minindu Vithanage Photography — Editorial / Portrait / Print
                    </option>
                    <option value="Full Creative Direction">
                      Combined — Design + Photography Direction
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
                    rows={4}
                    value={formState.message}
                    onChange={(e) => setFormState((s) => ({ ...s, message: e.target.value }))}
                    placeholder="Tell us about your timeline, goals, or location..."
                    className="mt-2 w-full resize-none border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-bright)] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  data-cursor="SEND"
                  className="inline-flex items-center gap-3 border border-[var(--accent-bright)] bg-[var(--accent-primary)] px-6 py-3.5 font-mono text-xs tracking-[0.2em] uppercase text-[var(--text-primary)] transition-all duration-300 hover:bg-[var(--accent-bright)]"
                >
                  Dispatch Brief
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
