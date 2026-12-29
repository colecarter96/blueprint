"use client";

import { FormEvent, memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PLATFORM_LABEL, coverUrl, embedSrc, parseVideoUrl, type ParsedVideo, type Platform, type Sample } from "@/lib/embeds";

type Item = { key: string; video: ParsedVideo; sample: Sample };
type Stat = { mountedAt?: number; loadedAt?: number; playingAt?: number; error?: string };
type Mode = "scroll" | "hover" | "off";

const ADDED_KEY = "embed-lab-added";

function toItem(sample: Sample): Item | null {
  const video = parseVideoUrl(sample.url);
  return video ? { key: `${video.platform}:${video.id}`, video, sample } : null;
}

function readAdded(): string[] {
  try {
    return JSON.parse(localStorage.getItem(ADDED_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeAdded(urls: string[]) {
  try {
    localStorage.setItem(ADDED_KEY, JSON.stringify(urls));
  } catch {
    // Storage can be unavailable (private mode); the lab still works without it.
  }
}

const ms = (a?: number, b?: number) => (a != null && b != null ? Math.round(b - a) : null);

function median(xs: number[]) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

/* ---------------- Card ---------------- */

type CardProps = {
  item: Item;
  live: boolean;
  stat?: Stat;
  register: (key: string, el: HTMLElement | null) => void;
  registerFrame: (key: string, el: HTMLIFrameElement | null) => void;
  onHover: (key: string | null) => void;
  onOpen: (key: string) => void;
  onLoaded: (key: string) => void;
};

const Card = memo(function Card({ item, live, stat, register, registerFrame, onHover, onOpen, onLoaded }: CardProps) {
  const { video, sample, key } = item;
  const cover = coverUrl(video);
  // Stable refs, so re-renders don't detach and re-attach the visibility observer.
  const cardRef = useCallback((el: HTMLElement | null) => register(key, el), [register, key]);
  const frameRef = useCallback((el: HTMLIFrameElement | null) => registerFrame(key, el), [registerFrame, key]);
  const vertical = video.vertical;
  const playing = live && stat?.playingAt != null;
  const startMs = ms(stat?.mountedAt, stat?.playingAt);

  let status = "cover only";
  if (stat?.error) status = `error ${stat.error}`;
  else if (live && startMs != null) status = `playing in ${startMs}ms`;
  else if (live && stat?.loadedAt) status = video.platform === "instagram" ? "loaded (no autoplay)" : "loaded…";
  else if (live) status = "loading…";

  return (
    <div className="mb-5 break-inside-avoid">
      <div
        ref={cardRef}
        onMouseEnter={() => onHover(key)}
        onMouseLeave={() => onHover(null)}
        className={`group relative w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111] ${
          vertical ? "aspect-[9/16]" : "aspect-video"
        }`}
      >
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_30%_20%,#222,#0b0b0b)]">
            <div className="text-center">
              <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/40">{PLATFORM_LABEL[video.platform]}</div>
              <div className="mt-1 text-[13px] text-white/60">no free cover</div>
            </div>
          </div>
        )}

        {live && (
          <iframe
            ref={frameRef}
            src={embedSrc(video, "preview")}
            onLoad={() => onLoaded(key)}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            className={`absolute inset-0 h-full w-full border-0 transition-opacity duration-300 ${
              playing || (stat?.loadedAt && video.platform === "instagram") ? "opacity-100" : "opacity-0"
            }`}
            title={sample.title || `${PLATFORM_LABEL[video.platform]} video`}
          />
        )}

        {/* Click layer: the grid opens details instead of letting people fiddle with tiny players. */}
        <button
          type="button"
          onClick={() => onOpen(key)}
          className="absolute inset-0 z-10 cursor-pointer"
          aria-label={`Open ${sample.title || "video"}`}
        />

        <span className="pointer-events-none absolute left-2.5 top-2.5 z-20 rounded-full bg-black/70 px-2 py-0.5 font-mono text-[10px] text-white/85 backdrop-blur">
          {PLATFORM_LABEL[video.platform]}
        </span>
        <span
          className={`pointer-events-none absolute bottom-2.5 left-2.5 z-20 rounded-full px-2 py-0.5 font-mono text-[10px] backdrop-blur ${
            stat?.error ? "bg-red-500/80 text-white" : "bg-black/70 text-white/70"
          }`}
        >
          {status}
        </span>
      </div>
      <div className="mt-2.5 px-0.5">
        <p className="truncate text-[14px] font-medium text-white/90">{sample.title || `@${sample.creator || video.id}`}</p>
        <p className="truncate text-[12px] text-white/45">
          {sample.creator ? `@${sample.creator}` : video.canonicalUrl}
          {sample.views ? ` · ${sample.views} views` : ""}
        </p>
      </div>
    </div>
  );
});

/* ---------------- Detail view ---------------- */

function Detail({ item, onClose }: { item: Item; onClose: () => void }) {
  const { video, sample } = item;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0c0c0c] md:flex-row">
        <div className="flex flex-1 items-center justify-center bg-black p-4">
          <div className={video.vertical ? "aspect-[9/16] h-[min(78vh,720px)] max-w-full" : "aspect-video w-full"}>
            <iframe
              src={embedSrc(video, "full")}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="h-full w-full rounded-xl border-0"
              title={sample.title || "Video"}
            />
          </div>
        </div>
        <aside className="w-full shrink-0 overflow-y-auto border-t border-white/10 p-6 md:w-[320px] md:border-l md:border-t-0">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/45">{PLATFORM_LABEL[video.platform]}</span>
            <button onClick={onClose} className="text-[13px] text-white/50 hover:text-white">
              Close
            </button>
          </div>
          <h2 className="mt-4 text-[20px] font-semibold leading-snug tracking-tight">{sample.title || "Untitled"}</h2>
          <p className="mt-1 text-[14px] text-white/55">
            {sample.creator && `@${sample.creator}`}
            {sample.views && ` · ${sample.views} views`}
          </p>

          <div className="mt-6 rounded-2xl border border-dashed border-white/15 p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">Why it&apos;s here</p>
            <p className="mt-2 text-[14px] text-white/50">The curator&apos;s note will go here.</p>
          </div>

          {sample.tags.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {sample.tags.map((t) => (
                <span key={t} className="rounded-full border border-white/15 px-2.5 py-1 text-[12px] text-white/70">
                  {t}
                </span>
              ))}
            </div>
          )}

          <a
            href={video.canonicalUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-block text-[13px] text-white/60 underline underline-offset-4 hover:text-white"
          >
            Open on {PLATFORM_LABEL[video.platform]} ↗
          </a>
        </aside>
      </div>
    </div>
  );
}

/* ---------------- Lab ---------------- */

export default function EmbedLab({ samples }: { samples: Sample[] }) {
  const [added, setAdded] = useState<string[]>([]);
  const [mode, setMode] = useState<Mode>("scroll");
  const [maxLive, setMaxLive] = useState(3);
  const [scrollLive, setScrollLive] = useState<string[]>([]);
  const [hovered, setHovered] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [stats, setStats] = useState<Record<string, Stat>>({});
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState("");
  const [filter, setFilter] = useState<Platform | "all">("all");

  const cardEls = useRef(new Map<string, HTMLElement>());
  const frameEls = useRef(new Map<string, HTMLIFrameElement>());
  const ratios = useRef(new Map<string, number>());

  useEffect(() => setAdded(readAdded()), []);

  const items = useMemo(() => {
    const all = [
      ...added.map((url) => ({ platform: "youtube" as Platform, url, title: "", creator: "", views: "", tags: [] })),
      ...samples,
    ]
      .map(toItem)
      .filter((x): x is Item => !!x);
    const seen = new Set<string>();
    return all.filter((i) => !seen.has(i.key) && seen.add(i.key) && (filter === "all" || i.video.platform === filter));
  }, [added, samples, filter]);

  const live = useMemo(() => {
    if (open) return new Set<string>(); // pause the grid while the detail view plays
    if (mode === "scroll") return new Set(scrollLive);
    if (mode === "hover") return new Set(hovered ? [hovered] : []);
    return new Set<string>();
  }, [mode, scrollLive, hovered, open]);

  const patchStat = useCallback((key: string, patch: Partial<Stat>) => {
    setStats((s) => ({ ...s, [key]: { ...s[key], ...patch } }));
  }, []);

  // Players report "playing" repeatedly; keep only the first one per mount.
  const markPlaying = useCallback((key: string, at: number) => {
    setStats((s) => (s[key]?.playingAt != null ? s : { ...s, [key]: { ...s[key], playingAt: at } }));
  }, []);

  // Reset timing each time a card's player is mounted.
  const prevLive = useRef(new Set<string>());
  useEffect(() => {
    const now = performance.now();
    live.forEach((k) => {
      if (!prevLive.current.has(k)) patchStat(k, { mountedAt: now, loadedAt: undefined, playingAt: undefined, error: undefined });
    });
    prevLive.current = live;
  }, [live, patchStat]);

  // Play-in-scroll: the cards most visible and closest to the middle of the screen get live players.
  const recompute = useCallback(() => {
    const mid = window.innerHeight / 2;
    const candidates = [...ratios.current.entries()]
      .filter(([, r]) => r >= 0.6)
      .map(([k]) => {
        const rect = cardEls.current.get(k)?.getBoundingClientRect();
        return { k, d: rect ? Math.abs(rect.top + rect.height / 2 - mid) : Infinity };
      })
      .sort((a, b) => a.d - b.d)
      .slice(0, maxLive)
      .map((c) => c.k)
      .sort();
    setScrollLive((cur) => (cur.join() === candidates.join() ? cur : candidates));
  }, [maxLive]);

  const io = useRef<IntersectionObserver | null>(null);
  useEffect(() => {
    io.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const key = (e.target as HTMLElement).dataset.key!;
          if (e.isIntersecting) ratios.current.set(key, e.intersectionRatio);
          else ratios.current.delete(key);
        });
        recompute();
      },
      { threshold: [0, 0.25, 0.6, 0.85, 1] }
    );
    cardEls.current.forEach((el) => io.current!.observe(el));
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(recompute);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.current?.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [recompute]);

  const register = useCallback((key: string, el: HTMLElement | null) => {
    const prev = cardEls.current.get(key);
    if (prev && prev !== el) io.current?.unobserve(prev);
    if (el) {
      el.dataset.key = key;
      cardEls.current.set(key, el);
      io.current?.observe(el);
    } else {
      cardEls.current.delete(key);
      ratios.current.delete(key);
    }
  }, []);

  const registerFrame = useCallback((key: string, el: HTMLIFrameElement | null) => {
    if (el) frameEls.current.set(key, el);
    else frameEls.current.delete(key);
  }, []);

  const onLoaded = useCallback(
    (key: string) => {
      patchStat(key, { loadedAt: performance.now() });
      const frame = frameEls.current.get(key);
      // YouTube only reports player events after the page says it's listening.
      if (key.startsWith("youtube:") && frame?.contentWindow) {
        frame.contentWindow.postMessage(JSON.stringify({ event: "listening", id: key, channel: "widget" }), "*");
      }
    },
    [patchStat]
  );

  // Player events: TikTok and YouTube both report state over postMessage.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      let key: string | undefined;
      frameEls.current.forEach((f, k) => {
        if (f.contentWindow === e.source) key = k;
      });
      if (!key) return;
      let data = e.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== "object") return;
      const now = performance.now();

      if (e.origin.includes("tiktok.com")) {
        if (data.type === "onStateChange" && data.value === 1) markPlaying(key, now);
        if (data.type === "onPlayerError") {
          const v = data.value;
          const error = v && typeof v === "object" ? [v.errorCode, v.errorType].filter(Boolean).join(" ") : String(v ?? "unknown");
          patchStat(key, { error });
        }
      } else if (e.origin.includes("youtube")) {
        if (data.event === "onError") patchStat(key, { error: String(data.info ?? "unknown") });
        const state = data.event === "onStateChange" ? data.info : data.info?.playerState;
        if (state === 1) markPlaying(key, now);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [patchStat, markPlaying]);

  const summary = useMemo(() => {
    const by: Record<Platform, { starts: number[]; errors: number; tested: number }> = {
      tiktok: { starts: [], errors: 0, tested: 0 },
      instagram: { starts: [], errors: 0, tested: 0 },
      youtube: { starts: [], errors: 0, tested: 0 },
    };
    Object.entries(stats).forEach(([k, s]) => {
      const p = k.split(":")[0] as Platform;
      if (!s.mountedAt) return;
      by[p].tested++;
      if (s.error) by[p].errors++;
      const t = ms(s.mountedAt, s.playingAt);
      if (t != null) by[p].starts.push(t);
    });
    return by;
  }, [stats]);

  const addLink = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseVideoUrl(input);
    if (!parsed) {
      setInputError("That doesn't look like a TikTok, Instagram or YouTube video link.");
      return;
    }
    const next = [input.trim(), ...added.filter((u) => u !== input.trim())];
    setAdded(next);
    writeAdded(next);
    setInput("");
    setInputError("");
  };

  const openItem = items.find((i) => i.key === open);

  return (
    <div className="min-h-screen bg-[#070707] text-white">
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#070707]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-[17px] font-semibold tracking-tight">Embed lab</h1>
            <p className="text-[12px] text-white/45">Testing official players for the Mobbin-style grid. Not linked from the site.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <div className="flex rounded-full border border-white/10 p-0.5">
              {(["scroll", "hover", "off"] as Mode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`rounded-full px-3 py-1 ${mode === m ? "bg-white text-black" : "text-white/60 hover:text-white"}`}
                >
                  {m === "scroll" ? "Play in scroll" : m === "hover" ? "Play on hover" : "Covers only"}
                </button>
              ))}
            </div>
            {mode === "scroll" && (
              <label className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-1 text-white/60">
                Live players
                <select
                  value={maxLive}
                  onChange={(e) => setMaxLive(Number(e.target.value))}
                  className="bg-transparent text-white outline-none"
                >
                  {[1, 2, 3, 4, 6].map((n) => (
                    <option key={n} value={n} className="bg-black">
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="flex rounded-full border border-white/10 p-0.5">
              {(["all", "tiktok", "instagram", "youtube"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`rounded-full px-3 py-1 ${filter === f ? "bg-white text-black" : "text-white/60 hover:text-white"}`}
                >
                  {f === "all" ? "All" : PLATFORM_LABEL[f]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-auto grid max-w-7xl gap-3 px-4 pb-4 sm:px-6 lg:grid-cols-[1fr_auto]">
          <form onSubmit={addLink} className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Paste any TikTok, Reel or YouTube / Shorts link to test it"
              className="min-w-0 flex-1 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[13px] outline-none placeholder:text-white/35 focus:border-white/30"
            />
            <button className="rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-black">Add</button>
          </form>
          <div className="flex flex-wrap gap-2 font-mono text-[11px] text-white/55">
            {(Object.keys(summary) as Platform[]).map((p) => {
              const s = summary[p];
              const m = median(s.starts);
              return (
                <span key={p} className="rounded-full border border-white/10 px-3 py-1.5">
                  {PLATFORM_LABEL[p]}: {s.tested ? `${m != null ? `${m}ms median start` : "no autoplay yet"} · ${s.errors} err · ${s.tested} tried` : "—"}
                </span>
              );
            })}
          </div>
          {inputError && <p className="text-[12px] text-red-400">{inputError}</p>}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="columns-2 gap-5 md:columns-3 lg:columns-4 xl:columns-5">
          {items.map((item) => (
            <Card
              key={item.key}
              item={item}
              live={live.has(item.key)}
              stat={stats[item.key]}
              register={register}
              registerFrame={registerFrame}
              onHover={setHovered}
              onOpen={setOpen}
              onLoaded={onLoaded}
            />
          ))}
        </div>
      </main>

      {openItem && <Detail item={openItem} onClose={() => setOpen(null)} />}
    </div>
  );
}
