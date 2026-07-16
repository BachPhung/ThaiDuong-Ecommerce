/**
 * Groups the store's Wix categories into 4 "departments" for the homepage
 * category cards, the desktop mega-menu and the mobile drawer.
 *
 * The group definitions list category *names* (verbatim Vietnamese). At render
 * time `resolveCategoryGroups()` matches them against the live Wix categories to
 * get real slugs/links; any live category not claimed by a group is collected
 * into a "Khác" group so nothing is ever dropped.
 */

export type GroupCategory = { name: string; slug: string; href: string };

export type ResolvedGroup = {
  group: string;
  image: string;
  /** "Xem nhóm →" target: the parent/root category showing the whole group. */
  viewAllHref: string;
  categories: GroupCategory[];
};

type GroupDef = {
  group: string;
  image: string;
  /** Parent/root category slug for the group (the "Xem nhóm →" link). Omitted
   *  groups fall back to their first category. Parent categories are NOT listed
   *  as rows to avoid a row that overlaps (is a superset of) its own siblings. */
  parentSlug?: string;
  categoryNames: string[];
};

/** Ordered department definitions (names matched case/diacritic-insensitively). */
export const GROUP_DEFS: GroupDef[] = [
  {
    group: "Phòng tắm & vệ sinh",
    image: "/thiet-bi-phong-tam.jpg",
    parentSlug: "thiết-bị-phòng-tắm",
    categoryNames: [
      "Bồn cầu & Nắp bồn cầu",
      "Sen & Vòi phòng tắm",
      "Bồn tắm",
      "Bồn tiểu nam",
      "Bình nóng lạnh",
      "Gương phòng tắm",
      "Phụ kiện phòng tắm",
    ],
  },
  {
    group: "Lavabo & tủ chậu",
    image: "/thiet-bi-phong-tam.jpg",
    categoryNames: ["Bộ tủ chậu", "Chậu rửa lavabo"],
  },
  {
    group: "Gạch & vật liệu",
    image: "/gach-op-lat.jpg",
    parentSlug: "gach-op-lat",
    categoryNames: [
      "Gạch lát nền",
      "Gạch phòng tắm",
      "Gạch sân vườn - Ngoài trời",
    ],
  },
  {
    group: "Nhà bếp",
    image: "/phong-khach.webp",
    parentSlug: "thiết-bị-nhà-bếp",
    categoryNames: [
      "Chậu rửa bát",
      "Vòi rửa bát",
      "Máy hút mùi",
      "Bếp từ & bếp gas",
    ],
  },
];

const normalize = (s: string): string =>
  s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

type LiveCategory = { name: string; slug: string };

const hrefFor = (slug: string): string =>
  `/list?category=${encodeURIComponent(slug)}`;

/**
 * Resolve the static group defs against the live Wix categories, matching by
 * normalized name. Only the 4 defined departments are returned — unmatched live
 * categories (e.g. the redundant "Thiết bị nhà bếp" parent, whose products are
 * already reachable via its subcategories) are intentionally not shown as a
 * separate "Khác" department. Group entries whose category exists on the store
 * link to its real slug; entries not (yet) on the store still render with a
 * slugified href so the layout matches the design.
 */
export function resolveCategoryGroups(
  liveCategories: LiveCategory[]
): ResolvedGroup[] {
  const bySlug = (name: string): string =>
    name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/đ/gi, "d")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const liveByName = new Map(liveCategories.map((c) => [normalize(c.name), c]));

  return GROUP_DEFS.map((def) => {
    const categories = def.categoryNames.map((name) => {
      const live = liveByName.get(normalize(name));
      const slug = live?.slug || bySlug(name);
      return { name, slug, href: hrefFor(slug) };
    });
    const viewAllHref = def.parentSlug
      ? hrefFor(def.parentSlug)
      : categories[0]?.href ?? "/list";
    return { group: def.group, image: def.image, viewAllHref, categories };
  });
}
