type JsonLdValue = Record<string, unknown>;

/**
 * Injecte un bloc de données structurées JSON-LD.
 * Les caractères spéciaux sont échappés pour que le contenu reste inoffensif
 * s'il est jamais repris dans du HTML.
 */
export function JsonLd({ data }: { data: JsonLdValue | JsonLdValue[] }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
