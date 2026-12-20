// What Aori is told of the conversation so far. Kept short: she only needs the recent turns to stay on topic.
export type Turn = { role: "user" | "assistant"; content: string };

export const HISTORY_TURNS = 12;

/** The history after one exchange, trimmed to the most recent turns. */
export function nextHistory(history: readonly Turn[], said: string, reply: string): Turn[] {
  return [...history, { role: "user" as const, content: said }, { role: "assistant" as const, content: reply }].slice(
    -HISTORY_TURNS,
  );
}

/** Reads a stored history, dropping anything that is not a turn. */
export function parseHistory(stored: string | null): Turn[] {
  if (!stored) return [];
  try {
    const value: unknown = JSON.parse(stored);
    if (!Array.isArray(value)) return [];
    return value
      .filter(
        (turn): turn is Turn =>
          typeof turn === "object" &&
          turn !== null &&
          (turn.role === "user" || turn.role === "assistant") &&
          typeof turn.content === "string",
      )
      .slice(-HISTORY_TURNS);
  } catch {
    return [];
  }
}
