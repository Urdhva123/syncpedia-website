import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { LucideIcon } from "lucide-react";

function tintRgb(hex: string): string {
  const h = String(hex || "").replace("#", "").trim();
  if (h.length === 6 && /^[0-9a-f]+$/i.test(h)) {
    return `${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}`;
  }
  return "61, 155, 143";
}

function playJoinSealSound() {
  if (typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0.2;
    master.connect(ctx.destination);

    const whoosh = ctx.createBuffer(1, ctx.sampleRate * 0.28, ctx.sampleRate);
    const data = whoosh.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const noise = ctx.createBufferSource();
    noise.buffer = whoosh;
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = "lowpass";
    nFilter.frequency.value = 1100;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.07, ctx.currentTime);
    nGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.28);
    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(master);
    noise.start();
    noise.stop(ctx.currentTime + 0.3);

    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const t = ctx.currentTime + 0.08 + i * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.28, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + 0.45);
    });

    window.setTimeout(() => {
      void ctx.close();
    }, 900);
  } catch {
    /* ignore */
  }
}

export function JoinSealOverlay({
  show,
  name,
  slug,
  tint,
  icon: Icon,
  imageUrl,
  onDone,
}: {
  show: boolean;
  name: string;
  slug: string;
  tint: string;
  icon: LucideIcon;
  imageUrl?: string;
  onDone: () => void;
}) {
  const rgb = useMemo(() => tintRgb(tint), [tint]);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const shards = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        key: i,
        angle: i * 36,
        delay: 0.12 + i * 0.035,
        size: i % 3 === 0 ? 9 : 6,
        radius: 78 + (i % 4) * 10,
      })),
    [],
  );

  useEffect(() => {
    if (!show) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      doneRef.current();
      return;
    }
    playJoinSealSound();
    const t = window.setTimeout(() => doneRef.current(), 2200);
    return () => window.clearTimeout(t);
  }, [show]);

  if (!show || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="join-seal-overlay pointer-events-none fixed inset-0 z-[115] overflow-hidden"
      style={{ "--join-rgb": rgb } as CSSProperties}
      aria-hidden
    >
      <div className="join-seal-veil absolute inset-0" />
      <div className="join-seal-stage absolute inset-0 grid place-items-center">
        <div className="join-seal-rig">
          <span className="join-seal-ring join-seal-ring-a" />
          <span className="join-seal-ring join-seal-ring-b" />
          <span className="join-seal-ring join-seal-ring-c" />
          <span className="join-seal-floor" />

          {shards.map((s) => (
            <span
              key={s.key}
              className="join-seal-shard"
              style={
                {
                  "--shard-angle": `${s.angle}deg`,
                  "--shard-delay": `${s.delay}s`,
                  "--shard-size": `${s.size}px`,
                  "--shard-radius": `${s.radius}px`,
                } as CSSProperties
              }
            />
          ))}

          <div className="join-seal-medal">
            <span className="join-seal-edge" style={{ transform: "translateZ(-16px)" }} />
            <span className="join-seal-edge" style={{ transform: "translateZ(-11px)" }} />
            <span className="join-seal-edge" style={{ transform: "translateZ(-6px)" }} />
            <div className="join-seal-face">
              {imageUrl ? (
                <img src={imageUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <Icon strokeWidth={1.6} className="h-12 w-12 text-white" />
              )}
              <span className="join-seal-shine" />
            </div>
          </div>
        </div>

        <div className="join-seal-copy">
          <p className="join-seal-kicker">You're in</p>
          <p className="join-seal-name">{name}</p>
          <p className="join-seal-slug">c/{slug}</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
