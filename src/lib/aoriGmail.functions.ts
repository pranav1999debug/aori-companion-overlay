// Unread Gmail messages for the signed-in Google account.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  accessToken: z.string().nullish(),
  maxResults: z.number().int().min(1).max(50).optional(),
});

type Email = { id: string; subject: string; from: string; date: string; snippet: string };

export const aoriGmail = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data }): Promise<{ error?: string; emails: Email[]; totalUnread?: number }> => {
    if (!process.env["GOOGLE_API_KEY"]) return { error: "Google API key not configured", emails: [] };

    const { accessToken, maxResults = 5 } = data;
    if (!accessToken) {
      return { error: "No OAuth access token provided. Gmail requires OAuth.", emails: [] };
    }

    const listRes = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}&q=is:unread`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    if (!listRes.ok) {
      console.error("Gmail list error:", await listRes.text());
      return { error: `Gmail API error: ${listRes.status}`, emails: [] };
    }

    const listData: any = await listRes.json();
    const messageIds: string[] = listData.messages?.map((m: any) => m.id) || [];
    if (messageIds.length === 0) return { emails: [], totalUnread: 0 };

    const emails = await Promise.all(
      messageIds.slice(0, maxResults).map(async (id): Promise<Email | null> => {
        const msgRes = await fetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
          { headers: { Authorization: `Bearer ${accessToken}` } },
        );
        if (!msgRes.ok) return null;
        const msg: any = await msgRes.json();
        const headers: { name: string; value: string }[] = msg.payload?.headers || [];
        const getHeader = (name: string) => headers.find((h) => h.name === name)?.value || "";
        return {
          id: msg.id,
          subject: getHeader("Subject"),
          from: getHeader("From"),
          date: getHeader("Date"),
          snippet: msg.snippet || "",
        };
      }),
    );

    return {
      emails: emails.filter((e): e is Email => e !== null),
      totalUnread: listData.resultSizeEstimate || messageIds.length,
    };
  });
