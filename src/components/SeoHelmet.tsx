import { Helmet } from "react-helmet-async";

export const SITE_CANONICAL_URL = "https://bemunashlema.co.il";
const DEFAULT_OG_IMAGE = "https://bemunashlema.co.il/shop-preview.jpg";
const SITE_NAME = "באמונה שלמה";

type SeoHelmetProps = {
  title: string;
  description: string;
  path?: string;
  image?: string;
  type?: "website" | "product" | "article";
  noIndex?: boolean;
  jsonLd?: Record<string, unknown>;
};

/**
 * Canonical SEO wrapper for every public route.
 * Keeps title, description, Open Graph, Twitter and canonical tags consistent.
 */
export const SeoHelmet = ({
  title,
  description,
  path = "",
  image,
  type = "website",
  noIndex,
  jsonLd,
}: SeoHelmetProps) => {
  const url = `${SITE_CANONICAL_URL}${path || "/"}`;
  const ogImage = image || DEFAULT_OG_IMAGE;

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />

      <meta property="og:type" content={type} />
      <meta property="og:locale" content="he_IL" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImage} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      <link rel="canonical" href={url} />

      {noIndex && <meta name="robots" content="noindex, nofollow" />}

      {jsonLd && (
        <script type="application/ld+json">
          {JSON.stringify({ "@context": "https://schema.org", ...jsonLd })}
        </script>
      )}
    </Helmet>
  );
};
