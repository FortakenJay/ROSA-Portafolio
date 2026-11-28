export type Embed = {
  provider: "youtube" | "vimeo" | "slides" | "speakerdeck";
  id: string;
  hash?: string;
  poster: string | null;
};

const IDS: Record<Embed["provider"], RegExp> = {
  youtube: /^[A-Za-z0-9_-]{11}$/,
  vimeo: /^\d{1,12}$/,
  slides: /^(e\/2PACX-)?[A-Za-z0-9_-]{20,200}$/,
  speakerdeck: /^[0-9a-f]{32}$/,
};

const VIMEO_HASH = /^[0-9a-f]{6,20}$/;

const POSTER_HOSTS = ["https://i.ytimg.com/", "https://i.vimeocdn.com/", "https://files.speakerdeck.com/"];

export function embedOf(value: unknown): Embed | null {
  if (!value || typeof value !== "object") return null;
  const row = value as { provider?: unknown; id?: unknown; hash?: unknown; poster?: unknown };
  const provider = row.provider;
  if (provider !== "youtube" && provider !== "vimeo" && provider !== "slides" && provider !== "speakerdeck") return null;
  const id = typeof row.id === "string" ? row.id : "";
  if (!IDS[provider].test(id)) return null;
  const poster = typeof row.poster === "string" && POSTER_HOSTS.some((host) => (row.poster as string).startsWith(host)) ? row.poster : null;
  if (provider !== "vimeo" || row.hash == null) return { provider, id, poster };
  if (typeof row.hash !== "string" || !VIMEO_HASH.test(row.hash)) return null;
  return { provider, id, hash: row.hash, poster };
}

export function embedSrc(embed: Embed) {
  if (embed.provider === "youtube") {
    return `https://www.youtube-nocookie.com/embed/${embed.id}?autoplay=1&rel=0&playsinline=1`;
  }
  if (embed.provider === "vimeo") {
    const hash = embed.hash ? `h=${embed.hash}&` : "";
    return `https://player.vimeo.com/video/${embed.id}?${hash}autoplay=1&dnt=1&title=0&byline=0&portrait=0`;
  }
  if (embed.provider === "slides") {
    return `https://docs.google.com/presentation/d/${embed.id}/embed?start=false&loop=false&delayms=3000`;
  }
  return `https://speakerdeck.com/player/${embed.id}`;
}

export function isVideoEmbed(embed: Embed) {
  return embed.provider === "youtube" || embed.provider === "vimeo";
}

export function embedName(embed: Embed) {
  return isVideoEmbed(embed) ? "Video" : "Slides";
}
