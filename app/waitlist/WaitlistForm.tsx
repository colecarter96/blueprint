"use client";

import { FormEvent, useId, useState } from "react";

const ROLES = [
  { value: "creator", label: "Creator" },
  { value: "editor", label: "Editor" },
  { value: "brand", label: "Brand / marketer" },
  { value: "agency", label: "Agency" },
  { value: "other", label: "Other" },
];

const INTERESTS = [
  { value: "hooks", label: "Hooks" },
  { value: "structure", label: "Story structure" },
  { value: "ctas", label: "CTAs" },
  { value: "editing", label: "Editing style" },
  { value: "thumbnails", label: "Thumbnails & covers" },
  { value: "formats", label: "Formats & trends" },
];

type Status = "idle" | "submitting" | "survey" | "saving" | "done" | "already" | "error";

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${
        active
          ? "border-white bg-white text-black"
          : "border-white/15 text-white/70 hover:border-white/40 hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}

export default function WaitlistForm({ align = "left" }: { align?: "left" | "center" }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState(""); // honeypot
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [interests, setInterests] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  const center = align === "center";

  const join = async (e: FormEvent) => {
    e.preventDefault();
    setStatus("submitting");
    setError("");
    const params = new URLSearchParams(window.location.search);
    const source = params.get("utm_source") || params.get("ref");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source, company }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "Something went wrong. Please try again.");
        setStatus("error");
        return;
      }
      if (data.alreadyJoined) {
        setStatus("already");
      } else {
        setToken(data.token ?? null);
        setStatus(data.token ? "survey" : "done");
      }
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
      setStatus("error");
    }
  };

  const saveSurvey = async () => {
    setStatus("saving");
    try {
      await fetch("/api/waitlist", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, role, interests }),
      });
    } catch {
      // The signup itself already succeeded; don't block on the optional survey.
    }
    setStatus("done");
  };

  const toggleInterest = (v: string) =>
    setInterests((cur) => (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]));

  if (status === "survey" || status === "saving") {
    return (
      <div className={`rounded-2xl border border-white/10 bg-[#0c0c0c]/80 p-5 backdrop-blur-xl sm:p-6 ${center ? "text-left" : ""}`}>
        <p className="flex items-center gap-2 text-[15px] font-medium text-white">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-[11px] text-black">✓</span>
          You&apos;re on the list. Two quick questions?
        </p>
        <p className="mt-1 text-[13px] text-white/50">Optional. It helps us decide what to build first.</p>

        <fieldset className="mt-5">
          <legend className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/45">I&apos;m a…</legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {ROLES.map((r) => (
              <Chip key={r.value} active={role === r.value} onClick={() => setRole(role === r.value ? null : r.value)}>
                {r.label}
              </Chip>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/45">
            I&apos;d mostly browse… <span className="normal-case tracking-normal">(pick any)</span>
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {INTERESTS.map((i) => (
              <Chip key={i.value} active={interests.includes(i.value)} onClick={() => toggleInterest(i.value)}>
                {i.label}
              </Chip>
            ))}
          </div>
        </fieldset>

        <div className="mt-6 flex items-center gap-4">
          <button
            type="button"
            onClick={saveSurvey}
            disabled={status === "saving" || (!role && interests.length === 0)}
            className="rounded-full bg-white px-5 py-2.5 text-[14px] font-semibold text-black transition hover:bg-white/90 disabled:opacity-40"
          >
            {status === "saving" ? "Saving…" : "Send"}
          </button>
          <button type="button" onClick={() => setStatus("done")} className="text-[14px] text-white/50 hover:text-white">
            Skip
          </button>
        </div>
      </div>
    );
  }

  if (status === "done" || status === "already") {
    return (
      <div className={`rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6 ${center ? "mx-auto max-w-md" : ""}`} role="status">
        <p className="text-[17px] font-medium text-white">
          {status === "done" ? "Thanks, you're all set." : "You're already on the list."}
        </p>
        <p className="mt-1 text-[14px] text-white/55">
          We&apos;ll email <span className="text-white">{email.trim()}</span> when early access opens.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={join} noValidate className={center ? "mx-auto max-w-md" : "max-w-md"}>
      <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0e0e0e]/90 p-1.5 pl-5 backdrop-blur-md transition-colors focus-within:border-white/40">
        <label htmlFor={`${id}-email`} className="sr-only">
          Email address
        </label>
        <input
          id={`${id}-email`}
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder="you@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-w-0 flex-1 bg-transparent text-[15px] text-white placeholder-white/35 outline-none"
        />
        <button
          type="submit"
          disabled={status === "submitting"}
          className="shrink-0 rounded-full bg-white px-4 py-2.5 text-[14px] font-semibold text-black transition hover:bg-white/90 disabled:opacity-60 sm:px-5"
        >
          {status === "submitting" ? "Joining…" : "Join waitlist"}
        </button>
      </div>

      {/* Honeypot, hidden from people and screen readers */}
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={company}
        onChange={(e) => setCompany(e.target.value)}
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
      />

      {status === "error" ? (
        <p className={`mt-3 text-[13px] text-red-400 ${center ? "text-center" : "pl-5"}`} role="alert">
          {error}
        </p>
      ) : (
        <p className={`mt-3 text-[13px] text-white/40 ${center ? "text-center" : "pl-5"}`}>
          Free early access. No spam.
        </p>
      )}
    </form>
  );
}
