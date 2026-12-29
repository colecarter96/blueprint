/**
 * Turns TikTok / Instagram / YouTube links into official embed players.
 * Shared by the embed lab and, later, the app itself.
 */

export type Platform = "tiktok" | "instagram" | "youtube";

export type Sample = {
  platform: Platform;
  url: string;
  title: string;
  creator: string;
  views: string;
  tags: string[];
};

export type ParsedVideo = {
  platform: Platform;
  id: string;
  /** YouTube Shorts, TikTok and Reels are vertical. */
  vertical: boolean;
  canonicalUrl: string;
};

/** "preview" = muted, looping, no controls (for the grid). "full" = normal player (for the detail view). */
export type PlayerMode = "preview" | "full";

export function parseVideoUrl(input: string): ParsedVideo | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\./, "");

  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) {
    const id = url.pathname.match(/\/(?:video|player\/v1)\/(\d+)/)?.[1];
    return id ? { platform: "tiktok", id, vertical: true, canonicalUrl: `https://www.tiktok.com/video/${id}` } : null;
  }

  if (host === "instagram.com") {
    const code = url.pathname.match(/\/(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)/)?.[1];
    return code
      ? { platform: "instagram", id: code, vertical: true, canonicalUrl: `https://www.instagram.com/reel/${code}/` }
      : null;
  }

  if (host === "youtube.com" || host === "youtu.be" || host === "youtube-nocookie.com") {
    let id: string | null = null;
    let vertical = false;
    if (host === "youtu.be") id = url.pathname.slice(1);
    else if (url.pathname.startsWith("/shorts/")) {
      id = url.pathname.split("/")[2];
      vertical = true;
    } else if (url.pathname.startsWith("/embed/")) id = url.pathname.split("/")[2];
    else id = url.searchParams.get("v");
    id = id?.match(/^[A-Za-z0-9_-]{11}/)?.[0] ?? null;
    if (!id) return null;
    return {
      platform: "youtube",
      id,
      vertical,
      canonicalUrl: vertical ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
    };
  }

  return null;
}

export function embedSrc(v: ParsedVideo, mode: PlayerMode): string {
  const preview = mode === "preview";

  if (v.platform === "tiktok") {
    // https://developers.tiktok.com/doc/embed-player/
    const p = new URLSearchParams({
      autoplay: "1",
      loop: "1",
      muted: preview ? "1" : "0",
      controls: preview ? "0" : "1",
      progress_bar: preview ? "0" : "1",
      play_button: preview ? "0" : "1",
      volume_control: preview ? "0" : "1",
      fullscreen_button: preview ? "0" : "1",
      timestamp: preview ? "0" : "1",
      music_info: "0",
      description: "0",
      rel: "0",
      native_context_menu: "0",
      closed_caption: "0",
    });
    return `https://www.tiktok.com/player/v1/${v.id}?${p}`;
  }

  if (v.platform === "instagram") {
    // Instagram offers no autoplay / mute / controls options for embeds.
    return `https://www.instagram.com/reel/${v.id}/embed/`;
  }

  const p = new URLSearchParams({
    autoplay: "1",
    mute: preview ? "1" : "0",
    controls: preview ? "0" : "1",
    loop: "1",
    playlist: v.id, // required for loop to work on a single video
    playsinline: "1",
    rel: "0",
    iv_load_policy: "3",
    enablejsapi: "1",
  });
  return `https://www.youtube-nocookie.com/embed/${v.id}?${p}`;
}

/** Free cover image. Only YouTube provides one; TikTok and Instagram stopped returning covers in their oEmbed data. */
export function coverUrl(v: ParsedVideo): string | null {
  return v.platform === "youtube" ? `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg` : null;
}

export const PLATFORM_LABEL: Record<Platform, string> = {
  tiktok: "TikTok",
  instagram: "Reels",
  youtube: "YouTube",
};
