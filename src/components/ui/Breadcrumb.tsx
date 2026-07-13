import Link from "next/link";
import { absoluteUrl } from "@/lib/siteConfig";

export type Crumb = { label: string; href?: string };

/**
 * Breadcrumb trail, e.g. "Trang chủ / Gạch ốp lát / Sản phẩm A". The last item
 * is the current page (bold, not linked). Renders BreadcrumbList JSON-LD for SEO.
 */
const Breadcrumb = ({
  items,
  className = "",
}: {
  items: Crumb[];
  className?: string;
}) => {
  if (items.length === 0) return null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.label,
      // Google requires absolute URLs in `item`; visible links stay relative.
      ...(it.href ? { item: absoluteUrl(it.href) } : {}),
    })),
  };

  return (
    <nav aria-label="Breadcrumb" className={className}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-500">
        {items.map((it, i) => {
          const isLast = i === items.length - 1;
          return (
            <li key={`${it.label}-${i}`} className="flex items-center gap-x-2">
              {it.href && !isLast ? (
                <Link
                  href={it.href}
                  className="transition-colors hover:text-primary"
                >
                  {it.label}
                </Link>
              ) : (
                <span
                  className={isLast ? "font-semibold text-gray-800" : undefined}
                  aria-current={isLast ? "page" : undefined}
                >
                  {it.label}
                </span>
              )}
              {!isLast && <span className="text-gray-300">/</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumb;
