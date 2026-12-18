import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type ChipTone = "paper" | "aqua" | "butter" | "caramel" | "leaf" | "berry";

const tones: Record<ChipTone, string> = {
  paper: "",
  aqua: "chip-aqua",
  butter: "chip-butter",
  caramel: "chip-caramel",
  leaf: "chip-leaf",
  berry: "chip-berry",
};

export function Chip({ tone = "paper", className, ...props }: ComponentProps<"span"> & { tone?: ChipTone }) {
  return <span className={cn("chip", tones[tone], className)} {...props} />;
}
