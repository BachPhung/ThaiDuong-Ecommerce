"use client";

import Image from "next/image";
import Link from "next/link";
import Slider from "react-slick";
import { IoChevronBack, IoChevronForward } from "react-icons/io5";
import { useRef } from "react";

interface SliderRef {
  slickNext: () => void;
  slickPrev: () => void;
  slickGoTo: (index: number) => void;
}

interface Slide {
  id: number;
  image: string;
  /**
   * Portrait/square image shown on mobile (< md). Prepare a version where the
   * important content fits a narrow frame, then set this path. Falls back to
   * `image` when omitted, so the hero never breaks.
   * Suggested: place files in /public and set e.g. "/phong-khach-mobile.webp".
   */
  mobileImage?: string;
  alt: string;
  eyebrow: string;
  title: string;
  description: string;
  buttonText: string;
  buttonLink: string;
}

const slides: Slide[] = [
  {
    id: 1,
    image: "/phong-khach.webp",
    mobileImage: "/phong-khach-m.jpg",
    alt: "Không gian sống hoàn thiện với vật liệu & thiết bị Thái Dương",
    eyebrow: "Vật liệu & thiết bị hoàn thiện",
    title: "Tất cả cho ngôi nhà của bạn",
    description:
      "Gạch ốp lát · Thiết bị vệ sinh · Nhà bếp · Sen vòi — xem mẫu trực tiếp tại cửa hàng, tư vấn miễn phí.",
    buttonText: "Xem tất cả sản phẩm",
    buttonLink: "/list?category=tat-ca-san-pham",
  },
  {
    id: 2,
    image: "/thiet-bi-phong-tam.jpg",
    mobileImage: "/thiet-bi-phong-tam-mb.jpg",
    alt: "Thiết bị phòng tắm Thái Dương",
    eyebrow: "Thiết bị vệ sinh",
    title: "Phòng tắm hiện đại",
    description: "Thiết bị phòng tắm chính hãng, đa dạng thương hiệu",
    buttonText: "Khám phá",
    buttonLink: "/list?category=thiết-bị-phòng-tắm",
  },
  {
    id: 3,
    image: "/gach-op-lat.jpg",
    mobileImage: "/gach-op-lat-mb.jpg",
    alt: "Gạch ốp lát đa dạng mẫu mã",
    eyebrow: "Đa dạng mẫu mã",
    title: "Gạch ốp lát",
    description: "Gạch vân đá marble, gạch vân gỗ, gạch giả cổ...",
    buttonText: "Xem sản phẩm",
    buttonLink: "/list?category=gach-op-lat",
  },
];

const HeroCarousel = () => {
  const sliderRef = useRef<SliderRef | null>(null);

  const settings = {
    dots: true,
    infinite: true,
    speed: 700,
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: true,
    autoplaySpeed: 5000,
    pauseOnHover: true,
    arrows: false,
    fade: true,
    dotsClass: "slick-dots !bottom-6 md:!bottom-8",
    customPaging: () => (
      <div className="w-3 h-3 rounded-full bg-white/40 hover:bg-white/60 transition-all duration-300" />
    ),
  };

  return (
    <div className="relative w-full h-[50vh] min-h-[420px] overflow-hidden">
      <Slider
        ref={(slider) => {
          sliderRef.current = slider;
        }}
        {...settings}
      >
        {slides.map((slide) => (
          <div key={slide.id}>
            <div className="h-[50vh] min-h-[420px] relative">
              {/* Background Image - art-directed per breakpoint */}
              <Image
                src={slide.mobileImage ?? slide.image}
                alt={slide.alt}
                fill
                className="object-cover md:hidden"
                priority={slide.id === 1}
                sizes="100vw"
              />
              <Image
                src={slide.image}
                alt={slide.alt}
                fill
                className="hidden object-cover md:block"
                priority={slide.id === 1}
                sizes="100vw"
              />

              {/* Left-heavy scrim for text legibility */}
              <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent md:from-black/60 md:via-black/25 md:to-transparent" />

              {/* Content */}
              <div className="absolute inset-0 flex items-center">
                <div className="mx-auto w-full max-w-[1400px] px-4 md:px-8">
                  <div className="max-w-xl">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-accent-gold drop-shadow-md md:text-sm">
                      {slide.eyebrow}
                    </p>
                    <h2 className="mb-4 font-serif text-3xl font-bold text-white drop-shadow-lg md:text-5xl lg:text-6xl">
                      {slide.title}
                    </h2>
                    <p className="mb-7 text-sm text-white/90 drop-shadow-md md:text-lg">
                      {slide.description}
                    </p>
                    <Link
                      href={slide.buttonLink}
                      className="inline-block px-8 py-3 bg-accent-gold hover:brightness-95 text-primary-dark font-semibold rounded transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105"
                    >
                      {slide.buttonText}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </Slider>

      {/* Custom Navigation Arrows */}
      <button
        onClick={() => sliderRef.current?.slickPrev()}
        className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 w-12 h-12 md:w-14 md:h-14 flex items-center justify-center text-white/70 hover:text-white transition-colors z-20 group"
        aria-label="Previous slide"
      >
        <IoChevronBack className="text-4xl md:text-5xl drop-shadow-lg group-hover:scale-110 transition-transform" />
      </button>
      <button
        onClick={() => sliderRef.current?.slickNext()}
        className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 w-12 h-12 md:w-14 md:h-14 flex items-center justify-center text-white/70 hover:text-white transition-colors z-20 group"
        aria-label="Next slide"
      >
        <IoChevronForward className="text-4xl md:text-5xl drop-shadow-lg group-hover:scale-110 transition-transform" />
      </button>
    </div>
  );
};

export default HeroCarousel;
