export type Embed = { provider: "youtube" | "slides" | "speakerdeck"; id: string; poster: string | null };

const IDS: Record<Embed["provider"], RegExp> = {
  youtube: /^[A-Za-z0-9_-]{11}$/,
  slides: /^(e\/2PACX-)?[A-Za-z0-9_-]{20,200}$/,
  speakerdeck: /^[0-9a-f]{32}$/,
};

const POSTER_HOSTS = ["https://i.ytimg.com/", "https://files.speakerdeck.com/"];

export function embedOf(value: unknown): Embed | null {
  if (!value || typeof value !== "object") return null;
  const row = value as { provider?: unknown; id?: unknown; poster?: unknown };
  const provider = row.provider;
  if (provider !== "youtube" && provider !== "slides" && provider !== "speakerdeck") return null;
  const id = typeof row.id === "string" ? row.id : "";
  if (!IDS[provider].test(id)) return null;
  const poster = typeof row.poster === "string" && POSTER_HOSTS.some((host) => (row.poster as string).startsWith(host)) ? row.poster : null;
  return { provider, id, poster };
}

export function embedSrc(embed: Embed) {
  if (embed.provider === "youtube") {
    return `https://www.youtube-nocookie.com/embed/${embed.id}?autoplay=1&rel=0&playsinline=1`;
  }
  if (embed.provider === "slides") {
    return `https://docs.google.com/presentation/d/${embed.id}/embed?start=false&loop=false&delayms=3000`;
  }
  return `https://speakerdeck.com/player/${embed.id}`;
}

export function embedName(embed: Embed) {
  if (embed.provider === "youtube") return "Video";
  return "Slides";
}
