import type { CSSProperties, JSX, ReactNode, RefObject } from "react";

export interface FlexCarouselItem {
  src: string;
  alt?: string;
  title?: string;
  subtitle?: string;
}

export interface FlexCarouselControls {
  next: () => void;
  previous: () => void;
}

export interface FlexCarouselProps {
  items?: FlexCarouselItem[];
  preset?: "liquid" | "ribbon" | "vortex" | "arch";
  intro?: "rise" | "bloom" | "spin" | "deal" | "none";
  fit?: "natural" | "portrait" | "square" | "landscape";
  cardHeight?: number;
  gap?: number;
  radius?: number;
  lensWidth?: number;
  lensHeight?: number;
  tilt?: number;
  roundness?: number;
  bend?: number;
  reach?: number;
  curl?: "twist" | "rise" | "fall";
  dispersion?: number;
  liquid?: number;
  followCursor?: boolean;
  squeeze?: number;
  focusOnClick?: boolean;
  autoplay?: boolean;
  interval?: number;
  captions?: boolean;
  captureWheel?: boolean;
  /** Controlled card index. When it changes, the row steps to that card in order. */
  index?: number;
  onChange?: (index: number, item: FlexCarouselItem) => void;
  onSelect?: (index: number, item: FlexCarouselItem) => void;
  /** Filled with imperative controls: one card forward/back, wrapping at the ends. */
  controlsRef?: RefObject<FlexCarouselControls | null>;
  /** Drag, wheel and keyboard navigation. Off: it moves only through controlsRef / index. */
  gestures?: boolean;
  /** Rendered under the caption (title + count), e.g. arrow buttons. Needs `captions`. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

declare const FlexCarousel: (props: FlexCarouselProps) => JSX.Element;
export default FlexCarousel;
