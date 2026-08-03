import { BRAND } from "@/lib/site";

type SyncpediaLogoProps = {
  size?: number;
  className?: string;
  rounded?: "lg" | "xl" | "2xl" | "none";
  /** Impressive 3D orbit / float for splash & hero */
  animate3d?: boolean;
};

const roundedClass = {
  none: "",
  lg: "rounded-lg",
  xl: "rounded-xl",
  "2xl": "rounded-[22px]",
} as const;

/** Official Syncpedia app icon — use on login, admin, and branding surfaces. */
export function SyncpediaLogo({
  size = 80,
  className = "",
  rounded = "2xl",
  animate3d = false,
}: SyncpediaLogoProps) {
  if (!animate3d) {
    return (
      <img
        src={BRAND.logo}
        alt="Syncpedia"
        width={size}
        height={size}
        className={`object-cover shadow-lg ring-1 ring-white/10 ${roundedClass[rounded]} ${className}`.trim()}
        decoding="async"
        draggable={false}
      />
    );
  }

  return (
    <div
      className={`syncpedia-logo-3d ${className}`.trim()}
      style={{ width: size, height: size }}
    >
      <div className="syncpedia-logo-3d-glow" />
      <div className="syncpedia-logo-3d-orbit">
        <img
          src={BRAND.logo}
          alt="Syncpedia"
          width={size}
          height={size}
          className={`syncpedia-logo-3d-face object-cover ${roundedClass[rounded]}`.trim()}
          decoding="async"
          draggable={false}
        />
        <span className="syncpedia-logo-3d-shine" />
      </div>
    </div>
  );
}

export function SyncpediaWordmark({ className = "" }: { className?: string }) {
  return (
    <h1 className={`font-serif text-[42px] leading-none tracking-tight ${className}`.trim()}>
      <span className="text-white">SYNC</span>
      <span className="text-[#e879f9]">Pedia</span>
    </h1>
  );
}
