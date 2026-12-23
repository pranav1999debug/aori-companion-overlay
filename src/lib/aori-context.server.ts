// Real-world lookups Aori's phone replies draw on. Every one fails soft: a lookup that breaks leaves her to answer alone.
import { describeWeather } from "./aori-context";

const AGENT = { "User-Agent": "AoriCompanion/1.0 (https://aori-companion-overlay.lovable.app)" };

async function getJson(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  try {
    const response = await fetch(url, { headers: { ...AGENT, ...headers } });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

function field(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>)[key] : undefined;
}
const num = (value: unknown) => (typeof value === "number" ? value : 0);
const str = (value: unknown) => (typeof value === "string" ? value : "");

export async function fetchWeather(latitude: number, longitude: number): Promise<{ summary: string; city: string | null } | null> {
  const [weather, place] = await Promise.all([
    getJson(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m,relative_humidity_2m,rain&timezone=auto`,
    ),
    getJson(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&zoom=10`),
  ]);
  const current = field(weather, "current");
  if (!current) return null;
  const address = field(place, "address");
  const city =
    str(field(address, "city")) || str(field(address, "town")) || str(field(address, "village")) || str(field(address, "state_district")) || null;
  return {
    city,
    summary: describeWeather({
      temperature: num(field(current, "temperature_2m")),
      feelsLike: num(field(current, "apparent_temperature")),
      code: num(field(current, "weather_code")),
      isDay: num(field(current, "is_day")) === 1,
      wind: num(field(current, "wind_speed_10m")),
      humidity: num(field(current, "relative_humidity_2m")),
      rain: num(field(current, "rain")),
    }),
  };
}

export async function fetchWikipedia(topic: string): Promise<{ title: string; extract: string; url: string } | null> {
  const search = await getJson(`https://en.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(topic)}&limit=1`);
  const pages = field(search, "pages");
  const key = Array.isArray(pages) ? str(field(pages[0], "key")) : "";
  if (!key) return null;
  const summary = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(key)}`);
  const extract = str(field(summary, "extract"));
  if (!extract || field(summary, "type") === "disambiguation") return null;
  return {
    title: str(field(summary, "title")) || topic,
    extract: extract.slice(0, 1200),
    url: str(field(field(field(summary, "content_urls"), "mobile"), "page")) || `https://en.wikipedia.org/wiki/${encodeURIComponent(key)}`,
  };
}

export type Video = { videoId: string; title: string; channel: string; thumbnail: string };

/** Asks the existing YouTube search service; an empty list means the phone falls back to a plain YouTube search link. */
export async function searchYoutube(query: string, googleToken: string | null, backend: { url: string; key: string }): Promise<Video[]> {
  try {
    const response = await fetch(`${backend.url}/functions/v1/aori-youtube-search`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: backend.key, Authorization: `Bearer ${backend.key}` },
      body: JSON.stringify({ query, maxResults: 6, ...(googleToken ? { accessToken: googleToken } : {}) }),
    });
    if (!response.ok) return [];
    const videos = field(await response.json(), "videos");
    if (!Array.isArray(videos)) return [];
    return videos
      .map((video) => ({
        videoId: str(field(video, "videoId")),
        title: str(field(video, "title")),
        channel: str(field(video, "channelTitle")),
        thumbnail: str(field(video, "thumbnail")),
      }))
      .filter((video) => video.videoId && video.title);
  } catch {
    return [];
  }
}

export function backendAddress(): { url: string; key: string } {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY");
  return { url, key };
}
