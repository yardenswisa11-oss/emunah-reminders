#!/usr/bin/env node
/**
 * Generates public/sitemap.xml at build time.
 * Lists every static public route plus every active product page from Supabase.
 * Run automatically via `predev` and `prebuild` npm scripts.
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync } from "fs";
import { resolve } from "path";

const BASE_URL = "https://bemunashlema.co.il";

const STATIC_ROUTES = [
  { path: "/app", priority: "0.8", changefreq: "weekly" },
  { path: "/shop", priority: "1.0", changefreq: "weekly" },
  // Category pages — keep in sync with src/lib/shopCategories.ts
  { path: "/shop/evening", priority: "0.9", changefreq: "weekly" },
  { path: "/shop/special", priority: "0.9", changefreq: "weekly" },
  { path: "/shop/premium", priority: "0.9", changefreq: "weekly" },
  { path: "/shop/daily", priority: "0.9", changefreq: "weekly" },
  { path: "/shop/long", priority: "0.9", changefreq: "weekly" },
  { path: "/shop/square", priority: "0.9", changefreq: "weekly" },
  { path: "/shop/volume", priority: "0.9", changefreq: "weekly" },
  { path: "/daily", priority: "0.8", changefreq: "weekly" },
  { path: "/about", priority: "0.8", changefreq: "monthly" },
  { path: "/club", priority: "0.7", changefreq: "monthly" },
  { path: "/gift-card", priority: "0.7", changefreq: "monthly" },
  { path: "/wishlist", priority: "0.5", changefreq: "monthly" },
  { path: "/checkout", priority: "0.5", changefreq: "monthly" },
  { path: "/returns", priority: "0.5", changefreq: "monthly" },
  { path: "/terms", priority: "0.5", changefreq: "monthly" },
  { path: "/privacy", priority: "0.5", changefreq: "monthly" },
  { path: "/accessibility", priority: "0.5", changefreq: "monthly" },
  { path: "/parasha", priority: "0.6", changefreq: "weekly" },
  { path: "/giving", priority: "0.7", changefreq: "monthly" },
  { path: "/giveaway", priority: "0.6", changefreq: "weekly" },
];

function loadEnv() {
  for (const file of [".env.production", ".env.development", ".env"]) {
    try {
      const text = readFileSync(resolve(file), "utf8");
      for (const line of text.split(/\r?\n/)) {
        const match = line.match(/^\s*VITE_(SUPABASE_[A-Z_]+)\s*=\s*["']?([^"'#\s]+)["']?/);
        if (match && !process.env[match[1]]) {
          process.env[match[1]] = match[2];
        }
      }
    } catch {
      // file may not exist in all environments
    }
  }
}

function toISODate(isoString) {
  if (!isoString) return undefined;
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString().split("T")[0];
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildSitemap(entries) {
  const urls = entries
    .map((e) => {
      const loc = `<loc>${escapeXml(`${BASE_URL}${e.path}`)}</loc>`;
      const lastmod = e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : "";
      const changefreq = e.changefreq ? `<changefreq>${e.changefreq}</changefreq>` : "";
      const priority = e.priority ? `<priority>${e.priority}</priority>` : "";
      return `  <url>\n    ${loc}\n    ${lastmod}\n    ${changefreq}\n    ${priority}\n  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

async function main() {
  loadEnv();

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.warn("[generate-sitemap] Supabase credentials missing; writing static sitemap only.");
    writeFileSync(resolve("public/sitemap.xml"), buildSitemap(STATIC_ROUTES));
    console.log(`[generate-sitemap] wrote ${STATIC_ROUTES.length} static entries`);
    return;
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  const { data: products, error } = await supabase
    .from("products")
    .select("slug, updated_at")
    .eq("active", true)
    .is("deleted_at", null)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[generate-sitemap] Supabase error:", error.message);
    process.exit(0); // non-fatal: keep existing sitemap
  }

  const entries = [...STATIC_ROUTES];

  for (const product of products || []) {
    if (!product.slug) continue;
    entries.push({
      path: `/product/${encodeURIComponent(product.slug)}`,
      priority: "0.8",
      changefreq: "weekly",
      lastmod: toISODate(product.updated_at),
    });
  }

  writeFileSync(resolve("public/sitemap.xml"), buildSitemap(entries));
  console.log(`[generate-sitemap] wrote ${entries.length} entries (${products?.length || 0} products)`);
}

main().catch((err) => {
  console.error("[generate-sitemap] failed:", err);
  process.exit(0); // non-fatal: keep existing sitemap
});
