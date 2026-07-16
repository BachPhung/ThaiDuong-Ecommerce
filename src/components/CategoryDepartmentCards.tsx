import Image from "next/image";
import Link from "next/link";
import { IoChevronForward } from "react-icons/io5";
import SectionHeading from "./ui/SectionHeading";
import Container from "./ui/Container";
import {
  getCatalogSnapshot,
  getCategoriesList,
} from "@/lib/productCatalog";
import { resolveCategoryGroups, ResolvedGroup } from "@/lib/categoryGroups";

/** Count distinct products whose categories fall in each group. */
function countByGroup(
  groups: ResolvedGroup[],
  categoriesById: Map<string, string>, // id -> slug
  productCollectionIds: string[][]
): Map<string, number> {
  const slugToGroup = new Map<string, string>();
  for (const g of groups) {
    for (const c of g.categories) slugToGroup.set(c.slug, g.group);
  }
  const counts = new Map<string, number>();
  for (const collectionIds of productCollectionIds) {
    const hitGroups = new Set<string>();
    for (const id of collectionIds) {
      const slug = categoriesById.get(id);
      const group = slug && slugToGroup.get(slug);
      if (group) hitGroups.add(group);
    }
    hitGroups.forEach((group) =>
      counts.set(group, (counts.get(group) ?? 0) + 1)
    );
  }
  return counts;
}

const CategoryDepartmentCards = async () => {
  let categories: Awaited<ReturnType<typeof getCategoriesList>>;
  let snapshot: Awaited<ReturnType<typeof getCatalogSnapshot>>;
  try {
    [categories, snapshot] = await Promise.all([
      getCategoriesList(),
      getCatalogSnapshot(),
    ]);
  } catch (e) {
    console.error("[homepage] category cards failed:", e);
    return null;
  }

  const groups = resolveCategoryGroups(categories).filter(
    (g) => g.categories.length > 0
  );
  const categoriesById = new Map(categories.map((c) => [c.id, c.slug]));
  const counts = countByGroup(
    groups,
    categoriesById,
    snapshot.map((p) => p.collectionIds ?? [])
  );

  return (
    <Container className="py-12 md:py-16">
      <SectionHeading uppercase>DANH MỤC SẢN PHẨM</SectionHeading>

      <div className="grid grid-cols-2 items-start gap-5 lg:grid-cols-4">
        {groups.map((group) => {
          const count = counts.get(group.group) ?? 0;
          const groupHref = group.viewAllHref;
          return (
            <div
              key={group.group}
              className="overflow-hidden rounded-xl border border-stone-200 bg-white transition-all hover:border-primary/40 hover:shadow-lg"
            >
              {/* Cover */}
              <Link
                href={groupHref}
                className="relative block h-[150px] w-full overflow-hidden"
              >
                {group.image ? (
                  <Image
                    src={group.image}
                    alt={group.group}
                    fill
                    className="object-cover"
                    sizes="(max-width: 1024px) 50vw, 25vw"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-primary to-green" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/5 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <h3 className="font-bold uppercase leading-tight text-white">
                    {group.group}
                  </h3>
                  <p className="text-xs font-medium text-accent-gold">
                    {count} sản phẩm
                  </p>
                </div>
              </Link>

              {/* Category rows */}
              <div>
                {group.categories.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={cat.href}
                    className="flex min-h-[44px] items-center justify-between gap-2 border-t border-stone-100 px-4 py-2.5 text-[13.5px] text-stone-700 transition-colors hover:bg-[#f7f5f0] hover:text-primary"
                  >
                    <span className="truncate">{cat.name}</span>
                    <IoChevronForward className="shrink-0 text-stone-400" aria-hidden />
                  </Link>
                ))}
                <Link
                  href={groupHref}
                  className="flex min-h-[44px] items-center border-t border-stone-100 px-4 py-2.5 text-sm font-semibold text-primary hover:bg-[#f7f5f0]"
                >
                  Xem nhóm →
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </Container>
  );
};

export default CategoryDepartmentCards;
