/** Source unique des constantes SEO du site (URL absolues, Open Graph, Twitter). */
export const SITE_URL = "https://algolab-omega.vercel.app";
export const SITE_NAME = "AlgoLab";
export const SITE_LOCALE = "fr_FR";
export const SITE_LANG = "fr";

/** Description générale du site, réutilisée en meta description et en données structurées. */
export const SITE_DESCRIPTION =
  "Structures de données et algorithmes expliqués avec des simulations pas à pas en français : pseudocode et code en C, Python, Java, TypeScript et JavaScript.";

/** URL absolue d'un chemin relatif (« /lecons » → « https://…/lecons »). */
export const absoluteUrl = (path = "/"): string =>
  path === "/" ? SITE_URL : `${SITE_URL}${path}`;

/**
 * Coupe une description à la limite de mots la plus proche de `max`
 * pour éviter qu'un moteur ne la tronque au milieu d'un mot.
 */
export function metaDescription(text: string, max = 158): string {
  const t = text.trim().replace(/\s+/g, " ");
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const space = cut.lastIndexOf(" ");
  const head = (space > 40 ? cut.slice(0, space) : cut).replace(/[ ,;:.–—-]+$/, "");
  return `${head}…`;
}

/** Route servie par `src/app/opengraph-image.tsx` (et réexportée par `twitter-image`). */
export const OG_IMAGE_PATH = "/opengraph-image";
export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;

const ogImage = (alt: string) => ({
  url: absoluteUrl(OG_IMAGE_PATH),
  width: OG_IMAGE_SIZE.width,
  height: OG_IMAGE_SIZE.height,
  alt,
});

interface PageMeta {
  path: string;
  title: string;
  description: string;
}

/**
 * Objet `openGraph` complet.
 * Attention : un `openGraph` défini dans une page remplace entièrement celui
 * du layout (fusion superficielle Next.js) — d'où les champs répétés ici.
 * `images` est indispensable : sans lui, la page enfant efface l'image
 * fournie par le fichier `opengraph-image` du segment racine.
 */
export function openGraph({ path, title, description }: PageMeta) {
  return {
    title,
    description,
    url: absoluteUrl(path),
    siteName: SITE_NAME,
    locale: SITE_LOCALE,
    type: "website" as const,
    images: [ogImage(title)],
  };
}

/** Carte Twitter/X. `images` évite que la page enfant perde l'image du segment racine. */
export function twitterCard({ title, description }: Omit<PageMeta, "path">) {
  return {
    card: "summary_large_image" as const,
    title,
    description,
    images: [ogImage(title)],
  };
}
