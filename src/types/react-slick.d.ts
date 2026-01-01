declare module "react-slick" {
  import { Component, ReactNode } from "react";

  interface Settings {
    children?: ReactNode;
    dots?: boolean;
    infinite?: boolean;
    speed?: number;
    slidesToShow?: number;
    slidesToScroll?: number;
    autoplay?: boolean;
    autoplaySpeed?: number;
    pauseOnHover?: boolean;
    arrows?: boolean;
    dotsClass?: string;
    customPaging?: (index: number) => JSX.Element;
    beforeChange?: (current: number, next: number) => void;
    afterChange?: (current: number) => void;
    fade?: boolean;
    cssEase?: string;
    swipe?: boolean;
    draggable?: boolean;
  }

  interface SliderMethods {
    slickNext: () => void;
    slickPrev: () => void;
    slickGoTo: (slideNumber: number) => void;
  }

  export default class Slider
    extends Component<Settings>
    implements SliderMethods
  {
    slickNext(): void;
    slickPrev(): void;
    slickGoTo(slideNumber: number): void;
  }
}
