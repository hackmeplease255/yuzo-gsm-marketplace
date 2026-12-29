import type { Service } from "@/lib/marketplace";

/** Visual theme used by the 3D-style product artwork for each tool. */
export type ArtworkTheme = {
  from: string;
  to: string;
  accent: string;
  glow: string;
  mark: string;
};

const themes: Record<string, ArtworkTheme> = {
  UnlockTool: { from: "#1b2a4a", to: "#080f1f", accent: "#f5b93b", glow: "#5b8dff", mark: "UnlockTool" },
  Chimera: { from: "#3a1230", to: "#150617", accent: "#ff7a59", glow: "#ff5a8a", mark: "Chimera" },
  "DFT Pro": { from: "#0f3340", to: "#04141c", accent: "#39d2c0", glow: "#37c9ff", mark: "DFT Pro" },
  TSM: { from: "#132a5c", to: "#060d23", accent: "#6ea8ff", glow: "#4f8cff", mark: "TSM" },
  AMT: { from: "#1d3b2a", to: "#07140d", accent: "#7ee787", glow: "#38d39f", mark: "AMT" },
  Phoenix: { from: "#4a1a0f", to: "#180604", accent: "#ffb648", glow: "#ff7a3c", mark: "Phoenix" },
  "053LLM": { from: "#2b1a4a", to: "#0c0720", accent: "#c49bff", glow: "#9b6bff", mark: "053LLM" },
  "MDM Fix": { from: "#143d3d", to: "#041414", accent: "#52e6d1", glow: "#2fd3c0", mark: "MDM Fix" },
  Cerberus: { from: "#3a0f1b", to: "#14040a", accent: "#ff6b7a", glow: "#ff4d6d", mark: "Cerberus" },
  Fenix: { from: "#4a2c0a", to: "#1a0d02", accent: "#ffc857", glow: "#ff9f1c", mark: "Fenix" },
  IAPro: { from: "#1c2a3f", to: "#070d16", accent: "#9ec5ff", glow: "#6aa4ff", mark: "iAPro" },
  IEZPro: { from: "#22304d", to: "#0a1120", accent: "#c7d7ff", glow: "#7fa8ff", mark: "iEZPro" },
  OTIX: { from: "#2b2340", to: "#0b0818", accent: "#b7a6ff", glow: "#8c78ff", mark: "OTIX" },
  "EFT Pro": { from: "#153146", to: "#06111c", accent: "#5fd4ff", glow: "#37b6ff", mark: "EFT Pro" },
  IMEI: { from: "#1b3352", to: "#081425", accent: "#72e5bd", glow: "#4fc3ff", mark: "IMEI" },
  Samsung: { from: "#101a3a", to: "#040814", accent: "#7aa7ff", glow: "#4f7dff", mark: "Samsung" },
  Xiaomi: { from: "#3d1608", to: "#160702", accent: "#ff8a3d", glow: "#ff6a1a", mark: "Xiaomi" },
  Tecno: { from: "#0f2a45", to: "#04101c", accent: "#4fb6ff", glow: "#2f9bff", mark: "Tecno" },
  Files: { from: "#16324a", to: "#07111c", accent: "#7ee0ff", glow: "#3fbfff", mark: "Files" },
};

const fallbackTheme: ArtworkTheme = {
  from: "#1b3268",
  to: "#0c1b3d",
  accent: "#f4d676",
  glow: "#5b8dff",
  mark: "TECHFIX",
};

export function artworkTheme(brand: string): ArtworkTheme {
  return themes[brand] ?? fallbackTheme;
}

/** Short category ribbon shown on the product package. */
export function serviceRibbon(category: string): string {
  if (category === "licenses") return "LICENSE";
  if (category === "rental") return "RENTAL";
  if (category === "files") return "FILES";
  return "IMEI / SN";
}

/** Short period label such as 6M, 12H or 2D taken from the real service name. */
export function servicePeriodLabel(service: Pick<Service, "name" | "duration_hours">): string {
  const months = service.name.match(/(\d+)\s*month/i);
  if (months) return `${months[1]}M`;
  const hours = service.name.match(/(\d+)\s*h(?:\b|our)/i);
  if (hours) return `${hours[1]}H`;
  const days = service.name.match(/(\d+)\s*day/i);
  if (days) return `${days[1]}D`;
  if (typeof service.duration_hours === "number" && service.duration_hours > 0) {
    return service.duration_hours >= 24
      ? `${Math.round(service.duration_hours / 24)}D`
      : `${service.duration_hours}H`;
  }
  return "";
}
