import { createFileRoute, getRouteApi, notFound, Link as FilterLink, type ErrorComponentProps } from "@tanstack/react-router";
import { ChevronLeft, Gift, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@/lib/router-compat";
import { seoHead, SITE_CANONICAL_URL } from "@/lib/seo";
import { STOREFRONT_PRODUCTS_QUERY, storefrontApiRequest, type ShopifyProduct } from "@/lib/shopify";
import { SHOP_CATEGORIES, findShopCategory, productInCategory, shopCategoryPath, productInDailySelection, categoryPromotionText } from "@/lib/shopCategories";
import ShopHeader from "@/components/shop/ShopHeader";
import ShopFooter from "@/components/shop/ShopFooter";
import NewsletterPopup from "@/components/shop/NewsletterPopup";
import PromoPopup from "@/components/shop/PromoPopup";
import { ProductCard } from "@/components/shop/ProductCard";
import { useMemo, useState } from "react";
import ShopFilters from "@/components/shop/ShopFilters";
import { EMPTY_SHOP_FILTERS, filterShopProducts } from "@/lib/shopFilters";
import { shopColorCards } from "@/lib/shopColorCards";

export const Route = createFileRoute("/shop_/$category")({
  validateSearch: (search: Record<string, unknown>): { shape?: string } =>
    typeof search["shape"] === "string" ? { shape: search["shape"] } : {},
  // Replace the outgoing shop before scroll restoration reveals its hero video.
  pendingMs: 0,
  pendingMinMs: 0,
  pendingComponent: CategoryPending,
  // Products are loaded on the server so Google and link previews see the full category.
  loader: async ({ params }) => {
    const category = findShopCategory(params.category);
    if (!category) throw notFound();
    const [productsRes, overrideRes] = await Promise.all([
      storefrontApiRequest(STOREFRONT_PRODUCTS_QUERY, { first: 200 }),
      supabase.from("category_images").select("label, promo_text").eq("key", category.key).maybeSingle(),
    ]);
    const all: ShopifyProduct[] = productsRes?.data?.products?.edges ?? [];
    return {
      key: category.key,
      label: overrideRes.data?.label || category.label,
      promotionText: categoryPromotionText(category.key, overrideRes.data?.promo_text),
      products: all.filter((p) => category.key === "daily"
        ? productInDailySelection(p.node.productType)
        : productInCategory(p.node.productType, category)),
    };
  },
  head: ({ params, loaderData }) => {
    const category = findShopCategory(params.category);
    const path = shopCategoryPath(params.category);
    if (!category || !loaderData) {
      return seoHead({
        title: "קטגוריה | באמונה שלמה",
        description: "חנות המטפחות של באמונה שלמה.",
        path,
        noIndex: true,
      });
    }
    return seoHead({
      title: category.seoTitle,
      description: category.seoDescription,
      path,
      jsonLd: {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "חנות", item: `${SITE_CANONICAL_URL}/shop` },
          { "@type": "ListItem", position: 2, name: loaderData.label, item: `${SITE_CANONICAL_URL}${path}` },
        ],
      },
    });
  },
  component: CategoryPage,
  notFoundComponent: CategoryNotFound,
  errorComponent: CategoryError,
});

const routeApi = getRouteApi("/shop_/$category");

function CategoryPending() {
  return (
    <div className="min-h-screen bg-background font-shop-body" dir="rtl">
      <ShopHeader />
      <main className="flex min-h-screen flex-col items-center gap-3 pt-20"
        role="status" aria-label="טוענת את הקטגוריה">
        <Loader2 className="h-10 w-10 animate-spin text-gold" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">טוענת את הקטגוריה…</p>
      </main>
    </div>
  );
}

function CategoryPage() {
  const { key, label, products, promotionText } = routeApi.useLoaderData();
  const { shape } = routeApi.useSearch();
  const selectedShape = shape === "long" || shape === "square" ? shape : "all";
  const category = findShopCategory(key);
  const others = SHOP_CATEGORIES.filter((c) => c.key !== key);
  const [filters, setFilters] = useState({ ...EMPTY_SHOP_FILTERS });
  const filtered = useMemo(() => filterShopProducts(
    key === "daily" ? products.filter((p) => productInDailySelection(p.node.productType, selectedShape)) : products,
    filters,
  ), [products, filters, key, selectedShape]);
  const cards = useMemo(() => shopColorCards(filtered), [filtered]);
  const totalCards = useMemo(() => shopColorCards(products).length, [products]);

  return (
    <div className="min-h-screen bg-background font-shop-body">
      <ShopHeader />
      <main dir="rtl" className="max-w-7xl mx-auto px-4 py-8 md:py-12">
        <nav aria-label="מיקום באתר" className="mb-5 flex items-center gap-1.5 text-xs md:text-sm text-warm-white/60">
          <Link to="/shop" className="hover:text-gold transition-colors">חנות</Link>
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="text-gold">{label}</span>
        </nav>

        <header className="mb-8 border-b border-gold/15 pb-6 text-right">
          {promotionText && (
            <div className="mx-auto mb-5 flex w-fit max-w-full flex-wrap items-center justify-center gap-2.5 rounded-xl border border-destructive/50 bg-destructive/15 px-4 py-3 text-center md:gap-3 md:px-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-destructive/25">
                <Gift className="h-5 w-5 text-promo-highlight" aria-hidden="true" />
              </span>
              <span className="max-w-full break-words font-shop text-2xl font-extrabold leading-tight text-promo-highlight md:text-3xl">{promotionText}</span>
              {promotionText === "2+1" && (
                <span className="font-shop text-sm font-bold leading-snug text-warm-white md:text-base">קונים 2 מקבלים 1 מתנה</span>
              )}
            </div>
          )}
          <h1 className="font-shop text-3xl md:text-5xl font-extrabold text-gradient-gold leading-tight">{label}</h1>
          {category && (
            <p className="mt-3 max-w-2xl text-sm md:text-base text-warm-white/80 leading-relaxed">{category.intro}</p>
          )}
          <p className="mt-3 text-xs md:text-sm text-warm-white/60">
            {totalCards} {totalCards === 1 ? "מוצר" : "מוצרים"}
          </p>
        </header>

        {key === "daily" && (
          <nav aria-label="סינון מטפחות יומיום" className="mb-6 flex flex-wrap gap-3">
            {[{ value: "all", label: "הכול" }, { value: "long", label: "לונגים" }, { value: "square", label: "מרובעות" }].map((option) => (
              <FilterLink
                key={option.value}
                to="/shop/$category"
                params={{ category: "daily" }}
                search={option.value === "all" ? {} : { shape: option.value }}
                resetScroll={false}
                activeOptions={{ exact: true, includeSearch: true }}
                aria-current={selectedShape === option.value ? "page" : undefined}
                className={`rounded-full px-6 py-3 text-base font-shop font-bold transition-colors ${selectedShape === option.value ? "bg-gradient-gold text-black shadow-gold" : "border border-gold/40 text-gold hover:bg-gold/10"}`}
              >
                {option.label}
              </FilterLink>
            ))}
          </nav>
        )}
        <ShopFilters key={key} value={filters} onChange={setFilters} count={cards.length} />
        {filtered.length === 0 ? (
          <div className="py-16 text-center space-y-4">
            <h2 className="font-shop text-xl font-bold text-warm-white">{products.length === 0 ? "עוד רגע יעלו לכאן דגמים חדשים" : "לא נמצאו מוצרים — נסי לשנות את הסינון"}</h2>
            <Link
              to="/shop"
              className="inline-flex items-center rounded-full bg-gradient-gold px-6 py-2.5 text-sm font-shop font-bold text-black shadow-gold"
            >
              לכל החנות
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6">
            {cards.map((card) => (
              <ProductCard key={card.key} product={card.product} variantId={card.variantId} />
            ))}
          </div>
        )}

        <section aria-labelledby="more-categories" className="mt-14 border-t border-gold/15 pt-8">
          <h2 id="more-categories" className="font-shop text-xl md:text-2xl font-bold text-gold mb-4">
            קטגוריות נוספות
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {others.map((c) => (
              <Link
                key={c.key}
                to={shopCategoryPath(c.key)}
                className="rounded-full border border-gold/40 px-5 py-2.5 text-sm font-shop font-bold text-gold transition-colors hover:bg-gold/10"
              >
                {c.label}
              </Link>
            ))}
            <Link
              to="/daily"
              className="rounded-full border border-gold/40 px-5 py-2.5 text-sm font-shop font-bold text-gold transition-colors hover:bg-gold/10"
            >
              מטפחות יומיום
            </Link>
            <Link
              to="/shop"
              className="rounded-full bg-gradient-gold px-5 py-2.5 text-sm font-shop font-bold text-black shadow-gold"
            >
              לכל החנות
            </Link>
          </div>
        </section>
      </main>
      <ShopFooter />
      <NewsletterPopup />
      <PromoPopup />
    </div>
  );
}

function CategoryMessage({ title }: { title: string }) {
  return (
    <div dir="rtl" className="min-h-screen bg-background font-shop-body flex flex-col items-center justify-center gap-5 px-4 text-center">
      <h1 className="font-shop text-2xl md:text-3xl font-bold text-warm-white">{title}</h1>
      <Link
        to="/shop"
        className="inline-flex items-center rounded-full bg-gradient-gold px-6 py-2.5 text-sm font-shop font-bold text-black shadow-gold"
      >
        חזרה לחנות
      </Link>
    </div>
  );
}

function CategoryNotFound() {
  return <CategoryMessage title="הקטגוריה לא נמצאה" />;
}

function CategoryError({ error }: ErrorComponentProps) {
  console.error(error);
  return <CategoryMessage title="לא הצלחנו לטעון את הקטגוריה, נסי שוב בעוד רגע" />;
}
