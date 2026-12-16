import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { buildFeedItems, renderFeedXml, type FeedProductRow } from "@/lib/merchantFeed";
import { SITE_CANONICAL_URL } from "@/lib/seo";

const PAGE = 500;

// Public, read-only product feed for Google Merchant Center. It reads only the
// catalog columns shoppers already see (anon key + public read policies).
export const Route = createFileRoute("/api/public/google-merchant-feed.xml")({
  server: {
    handlers: {
      GET: async () => {
        const url = process.env["SUPABASE_URL"];
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
        if (!url || !key) return new Response("Feed unavailable", { status: 503 });
        const supabase = createClient<Database>(url, key, {
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
          global: {
            fetch: (input, init) => {
              const h = new Headers(init?.headers);
              if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
              h.set("apikey", key);
              return fetch(input, { ...init, headers: h });
            },
          },
        });

        const rows: FeedProductRow[] = [];
        for (let from = 0; ; ) {
          const { data, error } = await supabase
            .from("products")
            .select(
              "id, slug, title, description, product_type, price, product_images ( url, position ), product_variants ( title, stock, position, options )",
            )
            .eq("active", true)
            .is("deleted_at", null)
            .order("sort_order", { ascending: true })
            .order("id", { ascending: true })
            .range(from, from + PAGE - 1);
          if (error) {
            console.error("merchant feed query failed", error.message);
            return new Response("Feed unavailable", { status: 503 });
          }
          rows.push(...(data as unknown as FeedProductRow[]));
          if (data.length === 0) break;
          from += data.length;
        }

        const xml = renderFeedXml(buildFeedItems(rows, SITE_CANONICAL_URL), SITE_CANONICAL_URL);
        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=900",
          },
        });
      },
    },
  },
});
