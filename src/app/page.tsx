import HeroCarousel from "@/components/HeroCarousel";
import CategoryList from "@/components/CategoryList";
import ProductList from "@/components/ProductList";
import { Suspense } from "react";
import Skeleton from "@/components/Skeleton";

export const runtime = 'edge';

const HomePage = () => {
  return (
    <div>
      <HeroCarousel />
      <CategoryList />
      {/* <Suspense fallback={<Skeleton />}> */}
      <ProductList title="SẢN PHẨM NỔI BẬT" horizontalScroll />
      {/* </Suspense> */}
    </div>
  );
};

export default HomePage;
