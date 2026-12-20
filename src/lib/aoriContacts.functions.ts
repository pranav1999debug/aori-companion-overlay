// Google contacts (name + phone) for the signed-in Google account, one page at a time.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  accessToken: z.string().min(1),
  pageToken: z.string().nullish(),
  pageSize: z.number().int().min(1).max(1000).optional(),
});

type Contact = { name: string; phone_numbers: string[]; email_addresses: string[] };

export const aoriContacts = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(
    async ({ data }): Promise<{ contacts: Contact[]; nextPageToken: string | null; totalPeople: number }> => {
      const params = new URLSearchParams({
        personFields: "names,phoneNumbers,emailAddresses",
        pageSize: String(data.pageSize || 200),
        sortOrder: "FIRST_NAME_ASCENDING",
      });
      if (data.pageToken) params.set("pageToken", data.pageToken);

      const res = await fetch(`https://people.googleapis.com/v1/people/me/connections?${params}`, {
        headers: { Authorization: `Bearer ${data.accessToken}` },
      });
      if (!res.ok) {
        console.error("Google People API error:", res.status, await res.text());
        throw new Error(`Google API error: ${res.status}`);
      }

      const body: any = await res.json();
      const contacts: Contact[] = (body.connections || [])
        .filter((c: any) => c.names?.length > 0 && c.phoneNumbers?.length > 0)
        .map((c: any) => ({
          name: c.names[0]?.displayName || "Unknown",
          phone_numbers: (c.phoneNumbers || [])
            .map((p: any) => (p.canonicalForm || p.value || "").replace(/[\s\-()]/g, ""))
            .filter(Boolean),
          email_addresses: (c.emailAddresses || []).map((e: any) => e.value || "").filter(Boolean),
        }));

      return {
        contacts,
        nextPageToken: body.nextPageToken || null,
        totalPeople: body.totalPeople || contacts.length,
      };
    },
  );
