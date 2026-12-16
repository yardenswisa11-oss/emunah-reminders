import { supabase } from "@/integrations/supabase/client";
import { canTrack } from "@/lib/consent";

const KEY = "affiliate_ref";
const VID = "affiliate_vid";
export const ATTRIBUTION_DAYS = 30;
const DAY_MS = 86_400_000;
const SLUG = /^[a-z0-9-]{2,40}$/;

/** Picks the affiliate slug from a landing URL: ?ref= first, then paid-ad click ids. */
export function refFromSearch(search: string): string | null {
  const p = new URLSearchParams(search);
  const ref = p.get("ref")?.trim().toLowerCase();
  if (ref && SLUG.test(ref)) return ref;
  if (p.get("gclid") || p.get("gbraid") || p.get("wbraid")) return "google-ads";
  if (p.get("fbclid")) return "facebook-ads";
  return null;
}

/** Stored ref stays valid for 30 days from the last link visit. */
export function readStoredRef(raw: string | null, now = Date.now()): string | null {
  try {
    const v = JSON.parse(raw ?? "null");
    if (typeof v?.ref !== "string" || typeof v.at !== "number") return null;
    return now - v.at < ATTRIBUTION_DAYS * DAY_MS ? v.ref : null;
  } catch {
    return null;
  }
}

let sessionRef: string | null = null;

export function currentAffiliateRef(): string | null {
  if (typeof window === "undefined") return null;
  return sessionRef ?? readStoredRef(localStorage.getItem(KEY));
}

function visitorId(): string {
  let id = localStorage.getItem(VID);
  if (!id) { id = crypto.randomUUID(); localStorage.setItem(VID, id); }
  return id;
}

async function send(ref: string, event: "visit" | "add_to_cart") {
  const allowed = await canTrack("analytics");
  await supabase.rpc("track_affiliate_event", { _slug: ref, _event: event, _visitor: allowed ? visitorId() : null as unknown as string });
}

const VISIT_DEDUPE_MS = 1_000;

/** Blocks only an immediate duplicate effect, never a later link opening. */
export function shouldCaptureAffiliateVisit(ref: string | null, previousRef: string, previousAt: number, now = Date.now()): boolean {
  return Boolean(ref && (ref !== previousRef || now - previousAt >= VISIT_DEDUPE_MS));
}

let lastCapturedRef = "";
let lastCapturedAt = 0;
export async function captureAffiliateVisit(search: string) {
  const ref = refFromSearch(search);
  if (!ref) {
    lastCapturedRef = "";
    lastCapturedAt = 0;
    return;
  }
  const now = Date.now();
  if (!shouldCaptureAffiliateVisit(ref, lastCapturedRef, lastCapturedAt, now)) return;
  lastCapturedRef = ref;
  lastCapturedAt = now;
  sessionRef = ref;
  if (await canTrack("analytics")) localStorage.setItem(KEY, JSON.stringify({ ref, at: now }));
  else localStorage.removeItem(KEY);
  void send(ref, "visit").catch(() => {});
}

export function trackAffiliateAddToCart() {
  const ref = currentAffiliateRef();
  if (ref) void send(ref, "add_to_cart").catch(() => {});
}
