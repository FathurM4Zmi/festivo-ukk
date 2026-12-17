const SPOTIFY_TYPES = ["track", "album", "playlist", "artist", "episode", "show"];

/**
 * Ubah link/URI Spotify apa pun menjadi URL embed yang bisa diputar di iframe.
 * Mendukung:
 *   https://open.spotify.com/track/ID
 *   https://open.spotify.com/intl-id/album/ID?si=...
 *   https://open.spotify.com/embed/playlist/ID
 *   spotify:artist:ID
 * Mengembalikan null bila bukan link Spotify yang valid.
 */
export function toSpotifyEmbed(input) {
  if (!input || typeof input !== "string") return null;

  const value = input.trim();

  const uriMatch = value.match(/^spotify:(track|album|playlist|artist|episode|show):([A-Za-z0-9]+)$/);
  if (uriMatch) {
    return `https://open.spotify.com/embed/${uriMatch[1]}/${uriMatch[2]}?utm_source=generator&theme=0`;
  }

  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (!/(^|\.)spotify\.com$/i.test(url.hostname)) return null;

  const parts = url.pathname.split("/").filter(Boolean);
  const embedIndex = parts.indexOf("embed");
  const segments = embedIndex >= 0 ? parts.slice(embedIndex + 1) : parts;
  const typeIndex = segments.findIndex((part) => SPOTIFY_TYPES.includes(part.toLowerCase()));

  if (typeIndex === -1) return null;

  const type = segments[typeIndex].toLowerCase();
  const id = segments[typeIndex + 1];
  if (!id || !/^[A-Za-z0-9]+$/.test(id)) return null;

  return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`;
}

/** True bila string adalah link/URI Spotify yang bisa di-embed. */
export const isValidSpotifyUrl = (input) => Boolean(toSpotifyEmbed(input));

/** Ambil tipe & id dari link/URI Spotify. */
export function parseSpotifyRef(input) {
  if (!input || typeof input !== "string") return null;

  const value = input.trim();
  const uriMatch = value.match(/^spotify:(track|album|playlist|artist|episode|show):([A-Za-z0-9]+)$/);
  if (uriMatch) return { type: uriMatch[1], id: uriMatch[2] };

  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (!/(^|\.)spotify\.com$/i.test(url.hostname)) return null;

  const parts = url.pathname.split("/").filter(Boolean);
  const embedIndex = parts.indexOf("embed");
  const segments = embedIndex >= 0 ? parts.slice(embedIndex + 1) : parts;
  const typeIndex = segments.findIndex((part) => SPOTIFY_TYPES.includes(part.toLowerCase()));
  if (typeIndex === -1) return null;

  const type = segments[typeIndex].toLowerCase();
  const id = segments[typeIndex + 1];
  if (!id || !/^[A-Za-z0-9]+$/.test(id)) return null;

  return { type, id };
}

const SPOTIFY_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";

/**
 * Ambil URL preview audio (30 detik) dari halaman embed Spotify.
 * Link track/album/playlist/artist semuanya didukung. Untuk album/playlist/artist,
 * semua lagu yang punya preview dikembalikan.
 */
export async function resolveSpotifyAudio(input) {
  const ref = parseSpotifyRef(input);
  if (!ref) return null;

  const res = await fetch(`https://open.spotify.com/embed/${ref.type}/${ref.id}`, {
    headers: {
      "User-Agent": SPOTIFY_UA,
      "Accept-Language": "en-US,en;q=0.9",
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error("Halaman Spotify tidak dapat dibuka.");

  const html = await res.text();
  const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
  if (!match) throw new Error("Data lagu Spotify tidak ditemukan.");

  let entity;
  try {
    const data = JSON.parse(match[1]);
    entity = data?.props?.pageProps?.state?.data?.entity;
  } catch {
    throw new Error("Data lagu Spotify tidak dapat dibaca.");
  }
  if (!entity) throw new Error("Data lagu Spotify tidak ditemukan.");

  const tracks = [];
  const push = (title, artist, audioUrl) => {
    if (!title || !audioUrl) return;
    if (tracks.some((item) => item.audio_url === audioUrl)) return;
    tracks.push({ title: String(title).trim(), artist: String(artist || "").trim(), audio_url: audioUrl });
  };

  if (entity.audioPreview?.url) {
    const artist =
      (entity.artists || []).map((item) => item.name).filter(Boolean).join(", ") || entity.subtitle || "";
    push(entity.name || entity.title, artist, entity.audioPreview.url);
  }

  for (const item of entity.trackList || []) {
    push(item.title || item.name, item.subtitle, item.audioPreview?.url);
  }

  if (!tracks.length) {
    throw new Error("Link Spotify ini tidak menyediakan preview audio. Coba link track yang bisa diputar.");
  }

  return {
    source: "spotify",
    type: ref.type,
    name: entity.name || entity.title || "",
    tracks,
  };
}

