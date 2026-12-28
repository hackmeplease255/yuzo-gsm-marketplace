import { KeyRound, Layers, Smartphone, type LucideIcon } from "lucide-react";

/** Icon shown for each catalogue category, in the same order as `categories`. */
export const categoryIcons: LucideIcon[] = [Smartphone, KeyRound, Layers];

export function categoryIcon(index: number): LucideIcon {
  return categoryIcons[index] ?? Smartphone;
}
