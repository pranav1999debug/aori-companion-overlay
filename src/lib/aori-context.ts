// Works out which real-world facts a message needs before Aori answers it: a Wikipedia topic, a YouTube search, the weather.

const NOT_A_TOPIC =
  /^(you|u|your|yours|she|he|it|this|that|these|those|me|i|my|mine|we|us|up|going on|happening|wrong|the time|time|the date|date|today|the weather|weather|love|life)\b/i;

function tidy(topic: string): string {
  return topic
    .replace(/[?!.~]+$/g, "")
    .replace(/\b(please|pls|yaar|na)$/i, "")
    .trim();
}

/** The subject to look up on Wikipedia, or null when the message is small talk. */
export function wikiTopic(message: string): string | null {
  const text = message.trim();
  const match =
    /^(?:hey aori[,\s]+|aori[,\s]+)?(?:who|what)\s+(?:is|was|are|were)\s+(?:an?\s+|the\s+)?(.+)$/i.exec(text) ??
    /\b(?:tell me about|wikipedia|wiki|search wikipedia for|look up)\s+(.+)$/i.exec(text);
  const topic = tidy(match?.[1] ?? "");
  if (topic.length < 2 || topic.length > 80 || NOT_A_TOPIC.test(topic)) return null;
  return topic;
}

/** What to search YouTube for, or null when the message asks for no video or song. */
export function youtubeQuery(message: string): string | null {
  const text = message.trim();
  const match =
    /\b(?:search|find|open)\s+(?:on\s+)?youtube\s+(?:for\s+)?(.+)$/i.exec(text) ??
    /\b(?:play|put on|search|find|show me)\s+(.+?)\s+(?:on|in|from)\s+youtube\b/i.exec(text) ??
    /^(?:hey aori[,\s]+|aori[,\s]+)?(?:please\s+)?(?:play|put on)\s+(?:me\s+)?(?:the\s+song\s+|some\s+)?(.+)$/i.exec(text) ??
    /^youtube\s+(.+)$/i.exec(text);
  const query = tidy(match?.[1] ?? "");
  if (query.length < 2 || query.length > 100 || /^(with me|a game|along|it|that|this)$/i.test(query)) return null;
  return query;
}

const WEATHER_LABELS: Record<number, string> = {
  0: "clear sky", 1: "mostly clear", 2: "partly cloudy", 3: "overcast", 45: "fog", 48: "freezing fog",
  51: "light drizzle", 53: "drizzle", 55: "heavy drizzle", 61: "light rain", 63: "rain", 65: "heavy rain",
  66: "freezing rain", 67: "heavy freezing rain", 71: "light snow", 73: "snow", 75: "heavy snow", 77: "snow grains",
  80: "light showers", 81: "showers", 82: "violent showers", 85: "snow showers", 86: "heavy snow showers",
  95: "thunderstorm", 96: "thunderstorm with hail", 99: "severe thunderstorm with hail",
};

export type CurrentWeather = {
  temperature: number;
  feelsLike: number;
  code: number;
  isDay: boolean;
  wind: number;
  humidity: number;
  rain: number;
};

/** The one line Aori is told about the weather outside, in the same wording the website uses. */
export function describeWeather(now: CurrentWeather): string {
  const label = WEATHER_LABELS[now.code] ?? "mixed weather";
  const rain = now.rain > 0 ? `, rain ${now.rain}mm` : "";
  return `Outside weather right now: ${label}, ${Math.round(now.temperature)}°C (feels like ${Math.round(now.feelsLike)}°C), wind ${Math.round(now.wind)} km/h, ${now.isDay ? "daytime" : "nighttime"}. humidity ${Math.round(now.humidity)}%${rain}.`;
}

/** Text fit to be spoken aloud: no stage directions, emoji or decoration. */
export function speakable(text: string): string {
  return text
    .replace(/\*[^*]*\*/g, " ")
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
    .replace(/[~_#`>|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
