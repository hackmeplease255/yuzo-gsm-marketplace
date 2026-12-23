import { useEffect, useState } from "react";
import {
  UnlockKeyhole,
  Cpu,
  ShieldCheck,
  Flame,
  Layers,
  Smartphone,
  Zap,
  KeyRound,
  FolderDown,
} from "lucide-react";

const brandSlugs: Record<string, string> = {
  "053LLM": "053llm",
  AMT: "amt",
  Cerberus: "cerberus",
  Chimera: "chimera",
  "DFT Pro": "dftpro",
  "EFT Pro": "eftpro",
  Fenix: "fenix",
  IAPro: "iapro",
  IEZPro: "iezpro",
  Infinix: "infinix",
  "MDM Fix": "mdmfix",
  OTIX: "otix",
  Phoenix: "phoenix",
  Samsung: "samsung",
  Tecno: "tecno",
  TSM: "tsm",
  UnlockTool: "unlocktool",
  Xiaomi: "xiaomi",
};

export function brandImageSrc(brand: string) {
  const slug = brandSlugs[brand];
  return slug ? `/brands/${slug}.png` : null;
}

function iconFor(brand: string) {
  if (brand === "UnlockTool") return UnlockKeyhole;
  if (brand === "Chimera" || brand === "Cerberus") return ShieldCheck;
  if (brand === "Phoenix" || brand === "Fenix") return Flame;
  if (brand === "TSM") return Cpu;
  if (brand === "DFT Pro") return Layers;
  if (brand === "Samsung" || brand === "Xiaomi" || brand === "Tecno" || brand === "Infinix")
    return Smartphone;
  if (brand === "Files" || brand === "IMEI") return FolderDown;
  return KeyRound;
}

export function BrandLogo({ brand, onFail }: { brand: string; onFail?: () => void }) {
  const slug = brandSlugs[brand];
  const [extension, setExtension] = useState<"png" | "svg" | null>("png");
  useEffect(() => setExtension("png"), [slug]);
  if (!slug || !extension) return null;
  return (
    <img
      className="brand-logo"
      src={`/brands/${slug}.${extension}`}
      alt={`${brand} logo`}
      width={640}
      height={400}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (extension === "png") {
          setExtension("svg");
        } else {
          setExtension(null);
          onFail?.();
        }
      }}
    />
  );
}

export function ProductArt({ brand, small = false }: { brand: string; small?: boolean }) {
  const Icon = iconFor(brand);
  const [logoFailed, setLogoFailed] = useState(false);
  useEffect(() => setLogoFailed(false), [brand]);
  const hasLogo = Boolean(brandSlugs[brand]) && !logoFailed;
  return (
    <div
      className={`product-art ${small ? "small" : ""} ${hasLogo ? "has-logo" : ""} art-${brand.toLowerCase().replace(/[^a-z]/g, "")}`}
    >
      <span className="product-circuit" />
      {hasLogo ? (
        <BrandLogo brand={brand} onFail={() => setLogoFailed(true)} />
      ) : (
        <div className="software-box">
          <span className="box-kicker">PROFESSIONAL GSM</span>
          <Icon strokeWidth={1.4} />
          <strong>{brand}</strong>
          <span className="box-bottom">
            <Zap size={9} /> POWERED BY TECHFIX
          </span>
        </div>
      )}
    </div>
  );
}
