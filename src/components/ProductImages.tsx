"use client";

import Image from "next/image";
import { useState } from "react";

const ProductImages = ({
  items,
  productName,
}: {
  items: any;
  productName: string;
}) => {
  const [index, setIndex] = useState(0);

  if (!items?.length) {
    return (
      <div className="h-[400px] md:h-[500px] lg:h-[600px] xl:h-[700px] flex items-center justify-center rounded-md bg-stone-100 text-gray-400">
        Chưa có hình ảnh
      </div>
    );
  }

  return (
    <div>
      <div className="h-[400px] md:h-[500px] lg:h-[600px] xl:h-[700px] relative">
        <Image
          src={items[index].image?.url}
          alt={`${productName} - hình ${index + 1}`}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 60vw"
          className="object-contain rounded-md"
        />
      </div>
      <div className="flex flex-wrap gap-4 md:gap-6 mt-6 justify-center">
        {items.map((item: any, i: number) => (
          <button
            type="button"
            className={`w-24 h-24 md:w-28 md:h-28 lg:w-32 lg:h-32 relative cursor-pointer rounded-md overflow-hidden border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
              index === i
                ? "border-primary"
                : "border-transparent hover:border-gray-300"
            }`}
            key={item._id}
            onClick={() => setIndex(i)}
            aria-label={`Xem ${productName} - hình ${i + 1}`}
            aria-current={index === i}
          >
            <Image
              src={item.image?.url}
              alt=""
              fill
              sizes="150px"
              className="object-cover"
            />
          </button>
        ))}
      </div>
    </div>
  );
};

export default ProductImages;
