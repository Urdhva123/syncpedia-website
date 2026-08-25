import { useEffect, useMemo, useState, type CSSProperties } from "react";
import goldCoin from "@/assets/syncpedia-gold-coin.png";
import { COIN_BURST_EVENT } from "@/lib/coin-burst-events";

type Burst = {
  id: number;
  amount: number;
};

type Particle = {
  key: string;
  left: number;
  delay: number;
  duration: number;
  size: number;
  drift: number;
  spinY: number;
  spinZ: number;
  depth: number;
  sway: number;
};

function playCoinCollectSound(coinCount: number) {
  if (typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);

    const blips = Math.min(12, Math.max(6, Math.round(coinCount / 3)));
    for (let i = 0; i < blips; i++) {
      const t = ctx.currentTime + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = i % 2 === 0 ? "triangle" : "square";
      osc.frequency.setValueAtTime(880 + (i % 4) * 110, t);
      osc.frequency.exponentialRampToValueAtTime(420 + (i % 3) * 40, t + 0.12);
      filter.type = "bandpass";
      filter.frequency.value = 1800;
      filter.Q.value = 4;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.35, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + 0.16);
    }

    // Soft whoosh / bag fill
    const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.35, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    const nGain = ctx.createGain();
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = "lowpass";
    nFilter.frequency.value = 900;
    nGain.gain.setValueAtTime(0.08, ctx.currentTime);
    nGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(master);
    noise.start();
    noise.stop(ctx.currentTime + 0.36);

    window.setTimeout(() => {
      void ctx.close();
    }, 1200);
  } catch {
    // Autoplay / unsupported — ignore
  }
}

/** Big 3D coin rain when coins are credited (quiz, check-in, RSVP, etc.). */
export function CoinBurstOverlay({
  burst,
  onDone,
}: {
  burst: Burst | null;
  onDone?: () => void;
}) {
  const [active, setActive] = useState<Burst | null>(null);

  useEffect(() => {
    if (!burst) return;
    setActive(burst);
    playCoinCollectSound(burst.amount);
    const t = window.setTimeout(() => {
      setActive(null);
      onDone?.();
    }, 3200);
    return () => window.clearTimeout(t);
  }, [burst, onDone]);

  const particles = useMemo<Particle[]>(() => {
    if (!active) return [];
    const count = Math.min(48, Math.max(28, active.amount * 4));
    return Array.from({ length: count }, (_, i) => {
      const wave = Math.floor(i / 12);
      return {
        key: `${active.id}-${i}`,
        left: 2 + Math.random() * 96,
        delay: wave * 0.18 + Math.random() * 0.45,
        duration: 1.5 + Math.random() * 1.1,
        size: 22 + Math.random() * 28,
        drift: -90 + Math.random() * 180,
        spinY: 360 + Math.random() * 720,
        spinZ: 180 + Math.random() * 540,
        depth: -180 + Math.random() * 360,
        sway: -24 + Math.random() * 48,
      };
    });
  }, [active]);

  if (!active) return null;

  return (
    <div
      className="coin-burst-overlay pointer-events-none fixed inset-0 z-[120] overflow-hidden"
      aria-hidden
    >
      <div className="coin-burst-flash absolute inset-0" />
      <div className="absolute left-1/2 top-[34%] z-10 -translate-x-1/2">
        <div className="coin-burst-badge inline-flex items-center gap-2.5 rounded-full bg-[#243447]/94 px-6 py-3 text-white shadow-[0_20px_50px_rgba(36,52,71,0.4)] ring-1 ring-white/15">
          <img src={goldCoin} alt="" className="coin-burst-badge-coin h-8 w-8 object-contain" />
          <span className="text-[26px] font-bold tabular-nums tracking-tight">+{active.amount}</span>
          <span className="text-[14px] font-semibold text-white/85">coins</span>
        </div>
      </div>
      {particles.map((p) => {
        const style = {
          left: `${p.left}%`,
          width: p.size,
          height: p.size,
          animationDelay: `${p.delay}s`,
          animationDuration: `${p.duration}s`,
          "--coin-drift": `${p.drift}px`,
          "--coin-sway": `${p.sway}px`,
          "--coin-spin-y": `${p.spinY}deg`,
          "--coin-spin-z": `${p.spinZ}deg`,
          "--coin-depth": `${p.depth}px`,
        } as CSSProperties;
        return (
          <span key={p.key} className="coin-burst-particle absolute" style={style}>
            <img src={goldCoin} alt="" className="coin-burst-particle-img h-full w-full object-contain" />
          </span>
        );
      })}
    </div>
  );
}

/** Listens app-wide so quiz / RSVP / enroll bursts work even without the daily hub. */
export function GlobalCoinBurst() {
  const [burst, setBurst] = useState<Burst | null>(null);
  useEffect(() => {
    const onAdd = (e: Event) => {
      const amount = Number((e as CustomEvent<{ amount?: number }>).detail?.amount) || 0;
      if (amount > 0) setBurst({ id: Date.now(), amount });
    };
    window.addEventListener(COIN_BURST_EVENT, onAdd);
    return () => window.removeEventListener(COIN_BURST_EVENT, onAdd);
  }, []);
  return <CoinBurstOverlay burst={burst} />;
}

