import { categories as categoriesModule } from "@wix/categories";
import Image from "next/image";
import { wixClientServer } from "@/lib/wixClientServer";

type CategoryItem = {
  id: string;
  name: string;
  image: string;
  slug: string;
};

function convertWixImageUrl(wixUrl: string | undefined): string {
  if (!wixUrl) return "/category.png";

  // Handle wix:image:// protocol URLs
  // Format: wix:image://v1/{mediaId}/{filename}#originWidth=X&originHeight=Y
  if (wixUrl.startsWith("wix:image://")) {
    const match = wixUrl.match(/wix:image:\/\/v1\/([^/]+)\//);
    if (match && match[1]) {
      return `https://static.wixstatic.com/media/${match[1]}`;
    }
  }

  // Return original if already a valid URL
  if (wixUrl.startsWith("http://") || wixUrl.startsWith("https://")) {
    return wixUrl;
  }

  return "/category.png";
}

const CategoryCard = ({
  category,
  className = "",
}: {
  category: CategoryItem;
  className?: string;
}) => {
  return (
    <a
      href={`/list?category=${category.slug}`}
      className={`group relative overflow-hidden cursor-pointer ${className}`}
    >
      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-all duration-500 z-10" />
      <Image
        src={category.image}
        alt={category.name}
        fill
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        className="object-cover transition-transform duration-700 group-hover:scale-110"
      />
      <div className="absolute bottom-0 left-0 right-0 z-20 p-4 md:p-6">
        <div className="relative">
          <span className="text-white text-sm md:text-base lg:text-lg font-medium tracking-wider drop-shadow-lg">
            {category.name}
          </span>
          <div className="absolute -bottom-2 left-0 w-0 h-0.5 bg-white/80 group-hover:w-full transition-all duration-500" />
        </div>
      </div>
    </a>
  );
};

const CategoryList = async () => {
  const wixClient = await wixClientServer();

  const res = await wixClient.categories.searchCategories(
    {},
    { treeReference: { appNamespace: "@wix/stores" } }
  );

  const categories: CategoryItem[] = (res.categories || [])
    .map((cat: categoriesModule.Category) => ({
      id: cat._id || "",
      name: cat.name || "",
      image: convertWixImageUrl(cat.image),
      slug: cat.slug || "",
    }))
    .sort((a, b) => {
      if (a.name === "Tất cả sản phẩm") return -1;
      if (b.name === "Tất cả sản phẩm") return 1;
      return 0;
    });

  const renderCategoryGrid = () => {
    if (categories.length === 0) {
      return (
        <div className="text-center text-gray-500 py-10">
          Không có danh mục nào
        </div>
      );
    }

    const rows: JSX.Element[] = [];
    let index = 0;

    // Row 1 - 2 large cards (first 2 items)
    if (index < categories.length) {
      const row1Items = categories.slice(index, index + 2);
      rows.push(
        <div
          key="row-1"
          className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-5"
        >
          {row1Items[0] && (
            <CategoryCard
              category={row1Items[0]}
              className="md:col-span-7 h-[250px] md:h-[320px] lg:h-[380px]"
            />
          )}
          {row1Items[1] && (
            <CategoryCard
              category={row1Items[1]}
              className="md:col-span-5 h-[250px] md:h-[320px] lg:h-[380px]"
            />
          )}
        </div>
      );
      index += 2;
    }

    // Remaining rows - 3 medium cards each
    while (index < categories.length) {
      const rowItems = categories.slice(index, index + 3);
      rows.push(
        <div
          key={`row-${index}`}
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-5"
        >
          {rowItems.map((cat, i) => (
            <CategoryCard
              key={cat.id}
              category={cat}
              className={`h-[200px] md:h-[240px] ${
                i === rowItems.length - 1 && rowItems.length < 3
                  ? "sm:col-span-2 md:col-span-1"
                  : ""
              }`}
            />
          ))}
        </div>
      );
      index += 3;
    }

    return rows;
  };

  return (
    <section className="py-12 md:py-16 px-4 md:px-8 lg:px-16 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-center gap-4 mb-10 md:mb-14">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-primary" />
          <div className="w-24 md:w-40 h-px bg-gradient-to-r from-primary/60 to-stone-300" />
        </div>
        <h2 className="text-xl md:text-2xl lg:text-3xl font-medium text-primary tracking-widest whitespace-nowrap">
          DANH MỤC SẢN PHẨM
        </h2>
        <div className="flex items-center gap-2">
          <div className="w-24 md:w-40 h-px bg-gradient-to-l from-primary/60 to-stone-300" />
          <div className="w-2 h-2 rounded-full bg-primary" />
        </div>
      </div>

      {/* Category Grid */}
      <div className="flex flex-col gap-4 md:gap-5">{renderCategoryGrid()}</div>
    </section>
  );
};

export default CategoryList;
