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
  title?: string;
  subtitle?: string;
  description?: string;
  buttonText?: string;
  buttonLink?: string;
}

const slides: Slide[] = [
  {
    id: 1,
    image: "/phong-khach.webp",
    mobileImage: "/phong-khach-m.jpg",
    alt: "Nội thất phòng khách cao cấp Thái Dương",
    title: "Phòng khách",
    description: "Nội thất phòng khách cao cấp",
    buttonText: "Xem ngay",
    buttonLink: "/list?category=tat-ca-san-pham",
  },
  {
    id: 2,
    image: "/thiet-bi-phong-tam.jpg",
    mobileImage: "/thiet-bi-phong-tam-mb.jpg",
    alt: "Thiết bị phòng tắm Thái Dương",
    buttonText: "Khám phá",
    buttonLink: "/list?category=thiết-bị-phòng-tắm",
  },
  {
    id: 3,
    image: "/gach-op-lat.jpg",
    mobileImage: "/gach-op-lat-mb.jpg",
    alt: "Gạch ốp lát đa dạng mẫu mã",
    subtitle: "Đa dạng mẫu mã",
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
    <div className="relative w-full h-[500px] lg:h-[750px] overflow-hidden">
      <Slider
        ref={(slider) => {
          sliderRef.current = slider;
        }}
        {...settings}
      >
        {slides.map((slide) => (
          <div key={slide.id}>
            <div className="h-[500px] lg:h-[750px] relative">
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

              {/* Overlay scrim for text legibility (darker on the left where the text sits) */}
              <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent md:from-black/20 md:via-black/10" />

              {/* Decorative Elements */}
              <div className="absolute inset-0 opacity-30 pointer-events-none">
                <div className="absolute top-10 left-10 w-32 h-32 rounded-full bg-accent-gold/30 blur-3xl" />
                <div className="absolute bottom-20 right-20 w-48 h-48 rounded-full bg-primary/20 blur-3xl" />
              </div>

              {/* Content */}
              <div className="absolute inset-0 flex items-center">
                <div className="w-full px-8 md:px-16 lg:px-24 xl:px-32">
                  <div className="max-w-2xl">
                    {slide.title && (
                      <h2 className="text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-serif font-bold text-white mb-4 drop-shadow-lg">
                        {slide.title}
                      </h2>
                    )}
                    {slide.subtitle && (
                      <p className="text-xl md:text-2xl lg:text-3xl text-accent-gold font-medium mb-4 drop-shadow-md">
                        {slide.subtitle}
                      </p>
                    )}
                    {slide.description && (
                      <p className="text-base md:text-lg text-white/90 mb-8 drop-shadow-md">
                        {slide.description}
                      </p>
                    )}
                    {slide.buttonText && slide.buttonLink && (
                      <Link
                        href={slide.buttonLink}
                        className="inline-block px-8 py-3 bg-accent-gold hover:brightness-95 text-primary-dark font-semibold rounded-sm transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105"
                      >
                        {slide.buttonText}
                      </Link>
                    )}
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
