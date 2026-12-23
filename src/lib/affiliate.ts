import { supabase } from "@/integrations/supabase/client";
import { canTrack } from "@/lib/consent";

const KEY = "affiliate_ref";
const VID = "affiliate_vid";
export const ATTRIBUTION_DAYS = 30;
const DAY_MS = 86_400_000;
const SLUG = /^[a-z0-9-]{2,40}$/;

/** Explicit Meta campaign links are separate from unclassified Meta click IDs. */
export function refFromSearch(search: string): string | null {
  const p = new URLSearchParams(search);
  const ref = p.get("ref")?.trim().toLowerCase();
  if (ref && SLUG.test(ref)) return ref === "facebook-ads" || ref === "instagram-ads" ? "facebook-paid" : ref;
  if (p.get("gclid") || p.get("gbraid") || p.get("wbraid")) return "google-ads";
  if (p.get("fbclid")) return "facebook-ads";
  return null;
}

/** The shop category link is kept alongside the affiliate for separate reports. */
export function campaignFromSearch(search: string): string | null {
  const campaign = new URLSearchParams(search).get("utm_content")?.trim().toLowerCase();
  return campaign && SLUG.test(campaign) ? campaign : null;
}

type StoredAttribution = { ref: string; campaign: string | null };

function readStoredAttribution(raw: string | null, now = Date.now()): StoredAttribution | null {
  try {
    const v = JSON.parse(raw ?? "null");
    if (typeof v?.ref !== "string" || typeof v.at !== "number") return null;
    if (now - v.at >= ATTRIBUTION_DAYS * DAY_MS) return null;
    return { ref: v.ref, campaign: typeof v.campaign === "string" && SLUG.test(v.campaign) ? v.campaign : null };
  } catch {
    return null;
  }
}

/** Stored ref stays valid for 30 days from the last link visit. */
export function readStoredRef(raw: string | null, now = Date.now()): string | null {
  return readStoredAttribution(raw, now)?.ref ?? null;
}

export function readStoredCampaign(raw: string | null, now = Date.now()): string | null {
  return readStoredAttribution(raw, now)?.campaign ?? null;
}

let sessionRef: string | null = null;
let sessionCampaign: string | null = null;

export function currentAffiliateRef(): string | null {
  if (typeof window === "undefined") return null;
  return sessionRef ?? readStoredRef(localStorage.getItem(KEY));
}

export function currentAffiliateCampaign(): string | null {
  if (typeof window === "undefined") return null;
  if (sessionRef) return sessionCampaign;
  return readStoredCampaign(localStorage.getItem(KEY));
}

function visitorId(): string {
  let id = localStorage.getItem(VID);
  if (!id) { id = crypto.randomUUID(); localStorage.setItem(VID, id); }
  return id;
}

async function send(ref: string, event: "visit" | "add_to_cart", campaign: string | null) {
  const allowed = await canTrack("analytics");
  await supabase.rpc("track_affiliate_event", {
    _slug: ref,
    _event: event,
    _visitor: allowed ? visitorId() : null as unknown as string,
    _campaign: campaign ?? undefined,
  });
}

const VISIT_DEDUPE_MS = 1_000;

/** Blocks only an immediate duplicate effect, never a later link or category opening. */
export function shouldCaptureAffiliateVisit(
  ref: string | null,
  previousRef: string,
  previousAt: number,
  now = Date.now(),
  campaign: string | null = null,
  previousCampaign: string | null = null,
): boolean {
  return Boolean(ref && (ref !== previousRef || campaign !== previousCampaign || now - previousAt >= VISIT_DEDUPE_MS));
}

let lastCapturedRef = "";
let lastCapturedCampaign: string | null = null;
let lastCapturedAt = 0;
export async function captureAffiliateVisit(search: string) {
  const ref = refFromSearch(search);
  if (!ref) {
    lastCapturedRef = "";
    lastCapturedCampaign = null;
    lastCapturedAt = 0;
    return;
  }
  const campaign = campaignFromSearch(search);
  const now = Date.now();
  if (!shouldCaptureAffiliateVisit(ref, lastCapturedRef, lastCapturedAt, now, campaign, lastCapturedCampaign)) return;
  lastCapturedRef = ref;
  lastCapturedCampaign = campaign;
  lastCapturedAt = now;
  sessionRef = ref;
  sessionCampaign = campaign;
  if (await canTrack("analytics")) localStorage.setItem(KEY, JSON.stringify({ ref, at: now, campaign }));
  else localStorage.removeItem(KEY);
  void send(ref, "visit", campaign).catch(() => {});
}

export function trackAffiliateAddToCart() {
  const ref = currentAffiliateRef();
  if (ref) void send(ref, "add_to_cart", currentAffiliateCampaign()).catch(() => {});
}
