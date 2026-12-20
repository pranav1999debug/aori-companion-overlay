/**
 * Aori Memory Vault — persistent indexed image memory.
 * Each captured snapshot is described by Gemini, faces extracted,
 * place/time recorded, then stored in `memory_vault` for later recall.
 */
import { supabase } from "@/integrations/supabase/client";
import { aoriVaultDescribe } from "@/lib/aoriVaultDescribe.functions";
import type { Snapshot } from "@/lib/snapshot-service";

export interface VaultFace { name?: string; description: string }
export interface VaultEntry {
  id: string;
  image_url: string;
  description: string;
  tags: string[];
  faces: VaultFace[];
  location_label: string | null;
  latitude: number | null;
  longitude: number | null;
  captured_at: string;
  source: string;
}

async function describeImage(base64: string): Promise<{ description: string; tags: string[]; faces: VaultFace[] }> {
  try {
    const data = await aoriVaultDescribe({ data: { image: base64, mimeType: "image/jpeg" } });
    return {
      description: data?.description || "",
      tags: data?.tags || [],
      faces: data?.faces || [],
    };
  } catch {
    return { description: "", tags: [], faces: [] };
  }
}

async function getDeviceId(): Promise<string> {
  let id = localStorage.getItem("aori_device_id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("aori_device_id", id);
  }
  return id;
}

async function getPlace(): Promise<{ label: string | null; lat: number | null; lon: number | null }> {
  // Best-effort, no prompt spam: only use cached city if available
  const cached = localStorage.getItem("aori_last_place");
  if (cached) {
    try { return JSON.parse(cached); } catch {}
  }
  return { label: null, lat: null, lon: null };
}

export function setLastPlace(label: string, lat?: number, lon?: number) {
  try {
    localStorage.setItem("aori_last_place", JSON.stringify({
      label, lat: lat ?? null, lon: lon ?? null,
    }));
  } catch {}
}

/** Index + persist a batch of snapshots. Returns saved entries. */
export async function saveSnapshotsToVault(snaps: Snapshot[]): Promise<VaultEntry[]> {
  const usable = snaps.filter((s) => s.url && s.base64);
  if (!usable.length) return [];
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const device_id = await getDeviceId();
  const place = await getPlace();
  const now = new Date().toISOString();

  const indexed = await Promise.all(usable.map(async (s) => {
    const meta = await describeImage(s.base64);
    return {
      user_id: user.id,
      device_id,
      image_url: s.url!,
      thumb_url: s.url!,
      source: s.source,
      description: meta.description,
      tags: meta.tags,
      faces: meta.faces as any,
      location_label: place.label,
      latitude: place.lat,
      longitude: place.lon,
      captured_at: now,
    };
  }));

  const { data, error } = await supabase
    .from("memory_vault")
    .insert(indexed)
    .select();
  if (error) {
    console.error("vault insert error", error);
    return [];
  }
  return (data as any) || [];
}

/** Detect "what/where was I on …" style recall queries. */
export function isVaultRecallQuery(text: string): boolean {
  const t = text.toLowerCase();
  return /\b(remember|recall|what (was|were) (i|we) doing|where (was|were) (i|we)|on (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|last (week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|yesterday|kal\s+(kya|kaha)|memory vault|show me (my )?(photo|memory|picture))\b/i.test(t)
    || /\b(20\d{2})\b/.test(t);
}

/** Heuristic date parser for natural-language recall (English-ish). */
function parseQueryDateRange(q: string): { start: Date; end: Date } | null {
  const now = new Date();
  const lc = q.toLowerCase();
  // ISO date / "may 1 2020"
  const months = ["january","february","march","april","may","june","july","august","september","october","november","december"];
  const monShort = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
  const ymd = lc.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (ymd) {
    const d = new Date(+(ymd[1] ?? 0), +(ymd[2] ?? 1) - 1, +(ymd[3] ?? 1));
    const e = new Date(d); e.setDate(e.getDate() + 1);
    return { start: d, end: e };
  }
  const mdy = lc.match(/(?:on\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:,?\s*(\d{4}))?/);
  if (mdy) {
    const m = monShort.indexOf(mdy[1] ?? "");
    const day = +(mdy[2] ?? 1);
    const yr = mdy[3] ? +mdy[3] : now.getFullYear();
    const d = new Date(yr, m, day);
    const e = new Date(d); e.setDate(e.getDate() + 1);
    return { start: d, end: e };
  }
  if (/\byesterday\b/.test(lc)) {
    const d = new Date(now); d.setDate(d.getDate() - 1); d.setHours(0, 0, 0, 0);
    const e = new Date(d); e.setDate(e.getDate() + 1);
    return { start: d, end: e };
  }
  if (/\blast week\b/.test(lc)) {
    const e = new Date(now);
    const d = new Date(now); d.setDate(d.getDate() - 7);
    return { start: d, end: e };
  }
  const yearOnly = lc.match(/\b(20\d{2})\b/);
  if (yearOnly) {
    const y = +(yearOnly[1] ?? now.getFullYear());
    return { start: new Date(y, 0, 1), end: new Date(y + 1, 0, 1) };
  }
  // Month name alone (treat as that month, current year)
  for (let i = 0; i < monShort.length; i++) {
    if (new RegExp(`\\b(${months[i]}|${monShort[i]})\\b`).test(lc)) {
      const y = now.getFullYear();
      return { start: new Date(y, i, 1), end: new Date(y, i + 1, 1) };
    }
  }
  return null;
}

/** Retrieve relevant vault entries for a recall query. */
export async function recallFromVault(query: string, limit = 5): Promise<VaultEntry[]> {
  const range = parseQueryDateRange(query);
  let q = supabase.from("memory_vault").select("*").order("captured_at", { ascending: false }).limit(limit);
  if (range) {
    q = q.gte("captured_at", range.start.toISOString()).lt("captured_at", range.end.toISOString());
  } else {
    // Keyword search on description
    const kw = query.replace(/[^\w\s]/g, " ").split(/\s+/).filter(w => w.length > 3).slice(0, 3);
    if (kw.length) q = q.ilike("description", `%${kw[0]}%`);
  }
  const { data, error } = await q;
  if (error) { console.error("vault recall error", error); return []; }
  return (data as any) || [];
}

export function summarizeEntriesForPrompt(entries: VaultEntry[]): string {
  if (!entries.length) return "(no matching memories found)";
  return entries.map((e, i) => {
    const when = new Date(e.captured_at).toLocaleString();
    const where = e.location_label ? ` at ${e.location_label}` : "";
    const faces = e.faces?.length ? ` Faces: ${e.faces.map(f => f.name || f.description).join("; ")}.` : "";
    return `(${i + 1}) ${when}${where} — ${e.description}${faces} [img:${e.image_url}]`;
  }).join("\n");
}
