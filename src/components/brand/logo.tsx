import Image from "next/image";
import { cn } from "@/lib/utils";
import wordmark from "../../../public/brand/pokecap-wordmark.webp";

interface LogoProps {
  /** Rendered width in CSS pixels; height follows the wordmark's proportions. */
  width?: number;
  priority?: boolean;
  className?: string;
}

/** The PokeCap wordmark, cut from the owner's logo artwork. */
export function Logo({ width = 148, priority = false, className }: LogoProps) {
  const height = Math.round((width * wordmark.height) / wordmark.width);
  return (
    <Image
      src={wordmark}
      alt="PokeCap"
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      sizes={`${width}px`}
      className={cn("h-auto select-none", className)}
      draggable={false}
    />
  );
}
