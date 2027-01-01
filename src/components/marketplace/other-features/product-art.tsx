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

export function BrandLogo({
  brand,
  onFail,
  overrideUrl,
}: {
  brand: string;
  onFail?: () => void;
  overrideUrl?: string | undefined;
}) {
  const slug = brandSlugs[brand];
  const [extension, setExtension] = useState<"png" | "svg" | null>("png");
  useEffect(() => setExtension("png"), [slug]);
  if (overrideUrl) {
    return (
      <img
        className="brand-logo"
        src={overrideUrl}
        alt={`${brand} logo`}
        width={640}
        height={400}
        loading="lazy"
        decoding="async"
        onError={onFail}
      />
    );
  }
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

export function ProductArt({
  brand,
  small = false,
  artworkUrl,
  brandLogoUrl,
}: {
  brand: string;
  small?: boolean;
  artworkUrl?: string | undefined;
  brandLogoUrl?: string | undefined;
}) {
  const Icon = iconFor(brand);
  const [logoFailed, setLogoFailed] = useState(false);
  const [artworkFailed, setArtworkFailed] = useState(false);
  useEffect(() => {
    setLogoFailed(false);
    setArtworkFailed(false);
  }, [brand, artworkUrl, brandLogoUrl]);

  if (artworkUrl && !artworkFailed) {
    return (
      <div className={`product-art ${small ? "small" : ""} has-artwork`}>
        <span className="product-circuit" />
        <img
          className="product-artwork-img"
          src={artworkUrl}
          alt={`${brand} service artwork`}
          loading="lazy"
          decoding="async"
          onError={() => setArtworkFailed(true)}
        />
      </div>
    );
  }

  const hasLogo = (Boolean(brandLogoUrl) || Boolean(brandSlugs[brand])) && !logoFailed;
  return (
    <div
      className={`product-art ${small ? "small" : ""} ${hasLogo ? "has-logo" : ""} art-${brand.toLowerCase().replace(/[^a-z]/g, "")}`}
    >
      <span className="product-circuit" />
      {hasLogo ? (
        <BrandLogo brand={brand} overrideUrl={brandLogoUrl} onFail={() => setLogoFailed(true)} />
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
