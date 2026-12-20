// Upcoming Google Calendar events for the signed-in Google account.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  accessToken: z.string().nullish(),
  maxResults: z.number().int().min(1).max(250).optional(),
  daysAhead: z.number().min(0).max(366).optional(),
});

type CalendarEvent = {
  id: string;
  summary: string;
  start: string;
  end: string;
  location: string | null;
  description: string | null;
};

export const aoriCalendar = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data }): Promise<{ error?: string; events: CalendarEvent[] }> => {
    if (!process.env["GOOGLE_API_KEY"]) return { error: "Google API key not configured", events: [] };

    const { accessToken, maxResults = 10, daysAhead = 7 } = data;
    if (!accessToken) {
      return { error: "No OAuth access token provided. Calendar requires OAuth.", events: [] };
    }

    const now = new Date();
    const future = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);
    const params = new URLSearchParams({
      maxResults: String(maxResults),
      orderBy: "startTime",
      singleEvents: "true",
      timeMin: now.toISOString(),
      timeMax: future.toISOString(),
    });

    const calRes = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    if (!calRes.ok) {
      console.error("Calendar API error:", await calRes.text());
      return { error: `Calendar API error: ${calRes.status}`, events: [] };
    }

    const calData: any = await calRes.json();
    const events: CalendarEvent[] = (calData.items || []).map((e: any) => ({
      id: e.id,
      summary: e.summary || "Untitled Event",
      start: e.start?.dateTime || e.start?.date || "",
      end: e.end?.dateTime || e.end?.date || "",
      location: e.location || null,
      description: e.description?.substring(0, 100) || null,
    }));
    return { events };
  });
