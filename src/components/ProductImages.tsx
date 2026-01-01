"use client";

import Image from "next/image";
import { useState } from "react";

const ProductImages = ({ items }: { items: any }) => {
  const [index, setIndex] = useState(0);

  return (
    <div>
      <div className="h-[400px] md:h-[500px] lg:h-[600px] xl:h-[700px] relative">
        <Image
          src={items[index].image?.url}
          alt=""
          fill
          sizes="(max-width: 1024px) 100vw, 60vw"
          className="object-contain rounded-md"
        />
      </div>
      <div className="flex gap-6 mt-6 justify-center">
        {items.map((item: any, i: number) => (
          <div
            className={`w-24 h-24 md:w-28 md:h-28 lg:w-32 lg:h-32 relative cursor-pointer rounded-md overflow-hidden border-2 transition-colors ${
              index === i
                ? "border-primary"
                : "border-transparent hover:border-gray-300"
            }`}
            key={item._id}
            onClick={() => setIndex(i)}
          >
            <Image
              src={item.image?.url}
              alt=""
              fill
              sizes="150px"
              className="object-cover"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProductImages;
