import { useState, useEffect, useRef, useCallback } from "react";
import { socket } from "../api/socket";
import api from "../api/axios";

const CHIP_VALUES = [1, 10, 50, 100, 500] as const;
type ChipValue = (typeof CHIP_VALUES)[number];

const CHIP_COLORS: Record<ChipValue, string> = {
  1: "#94a3b8",
  10: "#3b82f6",
  50: "#a855f7",
  100: "#f59e0b",
  500: "#ef4444",
};

interface RouletteState {
  phase: "BETTING" | "SPINNING" | "PAYING";
  timer: number;
  history: { number: number; color: string }[];
  lastWinningNumber: { number: number; color: string } | null;
}

interface Bet {
  type: "number" | "color" | "dozen" | "row";
  value: string | number;
  amount: number;
  color: string;
}

const WHEEL_ORDER = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const RED_NUMBERS = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const getNumberColor = (n: number) => n === 0 ? "green" : RED_NUMBERS.has(n) ? "red" : "black";

// ─── CHIP ────────────────────────────────────────────────────────────────────

function Chip({ amount, color }: { amount: number; color: string }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
      <div
        className="w-6 h-6 rounded-full border border-dashed border-white/60 flex items-center justify-center text-[8px] font-black shadow ring-1 ring-black/40"
        style={{ backgroundColor: color, color: "white" }}
      >
        {amount >= 1000 ? `${(amount / 1000).toFixed(1)}k` : amount}
      </div>
    </div>
  );
}

// ─── WHEEL ───────────────────────────────────────────────────────────────────

function RouletteWheel({ isSpinning, rotation }: { isSpinning: boolean; rotation: number }) {
  const svgSize = 300;
  const cx = svgSize / 2;
  const cy = svgSize / 2;
  const outerR = 136;
  const innerR = 88;
  const slotAngle = 360 / WHEEL_ORDER.length;

  return (
    <div className="relative flex items-center justify-center select-none">
      <div className="absolute top-[-8px] z-30">
        <svg width="22" height="22" viewBox="0 0 24 24">
          <path d="M12 22L2 2H22L12 22Z" fill="#10b981" />
        </svg>
      </div>
      <div className="absolute rounded-full border-4 border-emerald-900/60" style={{ width: svgSize + 16, height: svgSize + 16 }} />
      <div style={{ transform: `rotate(${rotation}deg)`, transition: isSpinning ? "transform 4s cubic-bezier(0.1,0.7,0.1,1)" : "none" }}>
        <svg width={svgSize} height={svgSize}>
          {WHEEL_ORDER.map((num, i) => {
            const angle = i * slotAngle - 90 - slotAngle / 2;
            const arc = (a: number, r: number) => ({ x: cx + r * Math.cos((a * Math.PI) / 180), y: cy + r * Math.sin((a * Math.PI) / 180) });
            const p1 = arc(angle, outerR), p2 = arc(angle + slotAngle, outerR);
            const p3 = arc(angle + slotAngle, innerR), p4 = arc(angle, innerR);
            const fill = getNumberColor(num) === "green" ? "#065f46" : getNumberColor(num) === "red" ? "#991b1b" : "#111827";
            const mid = angle + slotAngle / 2;
            const tx = cx + (outerR - 20) * Math.cos((mid * Math.PI) / 180);
            const ty = cy + (outerR - 20) * Math.sin((mid * Math.PI) / 180);
            return (
              <g key={num}>
                <path d={`M ${p1.x} ${p1.y} A ${outerR} ${outerR} 0 0 1 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${innerR} ${innerR} 0 0 0 ${p4.x} ${p4.y} Z`} fill={fill} stroke="#000" strokeWidth="0.8" />
                <text x={tx} y={ty} fill="white" fontSize="8" fontWeight="bold" textAnchor="middle" alignmentBaseline="middle" transform={`rotate(${mid + 90}, ${tx}, ${ty})`}>{num}</text>
              </g>
            );
          })}
          <circle cx={cx} cy={cy} r={innerR - 4} fill="#0d0d0d" stroke="#1f2937" strokeWidth="3" />
          <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fill="#10b981" fontSize="22" fontWeight="900" fontFamily="system-ui" letterSpacing="-1">NB</text>
        </svg>
      </div>
    </div>
  );
}

// ─── BETTING BOARD ────────────────────────────────────────────────────────────

function BettingBoard({ bets, onPlaceBet, disabled }: { bets: Bet[]; onPlaceBet: (type: Bet["type"], value: Bet["value"]) => void; disabled: boolean }) {
  const getBet = (type: string, value: any) => bets.find((b) => b.type === type && b.value === value);

  const NumberCell = ({ n }: { n: number }) => {
    const bet = getBet("number", n);
    const col = getNumberColor(n);
    return (
      <button disabled={disabled} onClick={() => onPlaceBet("number", n)}
        className={`relative h-9 w-full flex items-center justify-center font-bold text-xs border border-white/5 rounded transition-all ${disabled ? "opacity-40 cursor-not-allowed" : "hover:brightness-125 active:scale-95"}`}
        style={{ backgroundColor: col === "red" ? "#7f1d1d" : col === "green" ? "#064e3b" : "#1e293b", color: "white" }}>
        {n}
        {bet && <Chip amount={bet.amount} color={bet.color} />}
      </button>
    );
  };

  const OuterBtn = ({ type, value, label, bg = "#1e293b" }: { type: Bet["type"]; value: any; label: string; bg?: string }) => {
    const bet = getBet(type, value);
    return (
      <button disabled={disabled} onClick={() => onPlaceBet(type, value)}
        className={`relative flex-1 h-9 flex items-center justify-center font-bold text-[10px] border border-white/5 rounded tracking-widest uppercase transition-all ${disabled ? "opacity-40 cursor-not-allowed" : "hover:brightness-125 active:scale-95"}`}
        style={{ backgroundColor: bg, color: "white" }}>
        {label}
        {bet && <Chip amount={bet.amount} color={bet.color} />}
      </button>
    );
  };

  return (
    <div className="space-y-1.5">
      <div className="flex gap-1">
        <div className="w-10 flex">
          <button disabled={disabled} onClick={() => onPlaceBet("number", 0)}
            className={`w-full bg-emerald-950 border border-emerald-700/40 rounded flex items-center justify-center text-emerald-400 font-black text-xs relative transition-all ${disabled ? "opacity-40 cursor-not-allowed" : "hover:brightness-125"}`}>
            0
            {getBet("number", 0) && <Chip amount={getBet("number", 0)!.amount} color={getBet("number", 0)!.color} />}
          </button>
        </div>
        <div className="flex-1 grid grid-cols-12 gap-1">
          {Array.from({ length: 12 }, (_, c) => (
            <div key={c} className="flex flex-col-reverse gap-1">
              {[1, 2, 3].map((r) => <NumberCell key={r} n={c * 3 + r} />)}
            </div>
          ))}
        </div>
        <div className="w-10 flex flex-col-reverse gap-1">
          <OuterBtn type="row" value={1} label="2:1" />
          <OuterBtn type="row" value={2} label="2:1" />
          <OuterBtn type="row" value={3} label="2:1" />
        </div>
      </div>
      <div className="flex gap-1" style={{ marginLeft: "2.75rem", marginRight: "2.75rem" }}>
        <OuterBtn type="dozen" value={1} label="1st 12" />
        <OuterBtn type="dozen" value={2} label="2nd 12" />
        <OuterBtn type="dozen" value={3} label="3rd 12" />
      </div>
      <div className="flex gap-1" style={{ marginLeft: "2.75rem", marginRight: "2.75rem" }}>
        <OuterBtn type="color" value="red" label="Red" bg="#7f1d1d" />
        <OuterBtn type="color" value="black" label="Black" bg="#111827" />
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────

export default function Roulette({ balance, onBalanceUpdate }: { balance: number; onBalanceUpdate: (nb: number) => void }) {
  const [state, setState] = useState<RouletteState | null>(null);
  const [selectedChip, setSelectedChip] = useState<ChipValue>(10);
  const [bets, setBets] = useState<Bet[]>([]);
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winDisplay, setWinDisplay] = useState<{ amount: number; visible: boolean }>({ amount: 0, visible: false });

  // ─── REFS: evitan closures obsoletos en el useEffect del socket ───────────
  const betsRef = useRef<Bet[]>([]);           // siempre tiene las apuestas actuales
  const balanceRef = useRef<number>(balance);  // siempre tiene el balance actual
  const settledRef = useRef(false);            // evita doble-settle por re-render
  const currentRotationRef = useRef(0);
  const prevPhaseRef = useRef<string | null>(null);

  // Mantener refs sincronizados con el estado
  useEffect(() => { betsRef.current = bets; }, [bets]);
  useEffect(() => { balanceRef.current = balance; }, [balance]);

  // ─── SOCKET: sin dependencias de estado (usa solo refs) ──────────────────
  useEffect(() => {
    socket.on("rouletteState", (newState: RouletteState) => {
      const prevPhase = prevPhaseRef.current;

      // BETTING → SPINNING: arrancar animación
      if (prevPhase !== "SPINNING" && newState.phase === "SPINNING") {
        const winningNumber = newState.lastWinningNumber?.number ?? 0;
        const slotIndex = WHEEL_ORDER.indexOf(winningNumber);
        const targetAngle = slotIndex * (360 / WHEEL_ORDER.length);
        const newRotation = currentRotationRef.current + 360 * 5 + (360 - (currentRotationRef.current % 360)) + (360 - targetAngle);
        currentRotationRef.current = newRotation;
        setIsSpinning(true);
        setRotation(newRotation);
        setTimeout(() => setIsSpinning(false), 4000);
        settledRef.current = false; // reset para la nueva ronda
      }

      // SPINNING → PAYING: resolver apuestas UNA SOLA VEZ
      if (prevPhase === "SPINNING" && newState.phase === "PAYING" && !settledRef.current) {
        settledRef.current = true;
        resolveAndSync(newState.lastWinningNumber?.number ?? 0);
      }

      // PAYING → BETTING: limpiar para la siguiente ronda
      if (prevPhase === "PAYING" && newState.phase === "BETTING") {
        setBets([]);
        betsRef.current = [];
        setWinDisplay({ amount: 0, visible: false });
      }

      prevPhaseRef.current = newState.phase;
      setState(newState);
    });

    return () => { socket.off("rouletteState"); };
  }, []); // ← array vacío: se registra una sola vez, usa refs para los datos

  // ─── RESOLVER APUESTAS ────────────────────────────────────────────────────
  const resolveAndSync = async (winner: number) => {
    const currentBets = betsRef.current;
    if (currentBets.length === 0) return; // sin apuestas, nada que hacer

    const winAmount = currentBets.reduce((acc, bet) => {
      if (bet.type === "number" && Number(bet.value) === winner) return acc + bet.amount * 36;
      if (bet.type === "color" && winner !== 0 && bet.value === getNumberColor(winner)) return acc + bet.amount * 2;
      if (bet.type === "dozen" && winner !== 0) {
        if (bet.value === 1 && winner <= 12) return acc + bet.amount * 3;
        if (bet.value === 2 && winner >= 13 && winner <= 24) return acc + bet.amount * 3;
        if (bet.value === 3 && winner >= 25) return acc + bet.amount * 3;
      }
      if (bet.type === "row" && winner !== 0) {
        const col = winner % 3 === 0 ? 3 : winner % 3;
        if (bet.value === col) return acc + bet.amount * 3;
      }
      return acc;
    }, 0);

    if (winAmount > 0) {
      setWinDisplay({ amount: winAmount, visible: true });
    }

    try {
      await api.post("/users/roulette-settle", {
        bets: currentBets.map((b) => ({ type: b.type, value: b.value, amount: b.amount })),
        winner,
      });
      // Refrescar saldo real desde el backend
      onBalanceUpdate(-1);
    } catch {
      // Fallback local: solo sumar ganancias (el coste ya fue descontado al apostar)
      if (winAmount > 0) onBalanceUpdate(balanceRef.current + winAmount);
    }
  };

  // ─── COLOCAR APUESTA ─────────────────────────────────────────────────────
  const handlePlaceBet = useCallback((type: Bet["type"], value: Bet["value"]) => {
    if (state?.phase !== "BETTING") return;
    if (balanceRef.current < selectedChip) return; // no puedes apostar más de lo que tienes

    // Descontar ficha del balance ANTES de actualizar las apuestas
    onBalanceUpdate(balanceRef.current - selectedChip);

    setBets((prev) => {
      const idx = prev.findIndex((b) => b.type === type && b.value === value);
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], amount: updated[idx].amount + selectedChip };
        return updated;
      }
      return [...prev, { type, value, amount: selectedChip, color: CHIP_COLORS[selectedChip] }];
    });
  }, [state?.phase, selectedChip, onBalanceUpdate]);

  if (!state) return <div className="text-emerald-500 animate-pulse font-black text-center py-20 tracking-widest text-sm">CONNECTING TO TABLE...</div>;

  const totalBet = bets.reduce((a, b) => a + b.amount, 0);
  const phaseColor = state.phase === "BETTING" ? "text-emerald-400" : state.phase === "SPINNING" ? "text-amber-400" : "text-blue-400";

  return (
    <div className="bg-[#0e1014] border border-white/[0.06] rounded-[2.5rem] p-6 lg:p-10 shadow-2xl relative overflow-hidden">

      {winDisplay.visible && (
        <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none bg-black/60 backdrop-blur-sm">
          <div className="border border-emerald-500/60 bg-black p-8 rounded-3xl text-center">
            <p className="text-emerald-500 text-[10px] font-black uppercase tracking-[0.3em] mb-3">Winner</p>
            <p className="text-white text-5xl font-black">+{winDisplay.amount.toLocaleString()}</p>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-10 items-start">

        <div className="flex flex-col items-center gap-8">
          <div className="flex items-center gap-5 bg-white/[0.04] px-6 py-3 rounded-2xl border border-white/[0.06] w-full justify-between">
            <div>
              <p className="text-[9px] text-gray-600 font-black uppercase tracking-widest mb-0.5">Phase</p>
              <p className={`font-black text-sm italic ${phaseColor}`}>{state.phase}</p>
            </div>
            <div className="w-px h-8 bg-gray-800" />
            <div className="text-right">
              <p className="text-[9px] text-gray-600 font-black uppercase tracking-widest mb-0.5">Timer</p>
              <p className="text-white font-mono font-black text-2xl">{state.timer}s</p>
            </div>
          </div>

          <RouletteWheel isSpinning={isSpinning} rotation={rotation} />

          <div className="w-full bg-black/30 p-4 rounded-2xl border border-white/[0.04]">
            <p className="text-[9px] text-gray-600 font-black uppercase tracking-[0.25em] text-center mb-3">Recent</p>
            <div className="flex justify-center gap-1.5 overflow-hidden">
              {state.history.slice(0, 10).map((h, i) => (
                <div key={i} className="w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black border border-white/10 shrink-0"
                  style={{ backgroundColor: h.color === "red" ? "#7f1d1d" : h.color === "green" ? "#064e3b" : "#1e293b", opacity: 1 - i * 0.08, transform: `scale(${1 - i * 0.04})`, color: "white" }}>
                  {h.number}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex justify-center gap-3 bg-black/40 p-3 rounded-2xl border border-white/[0.04]">
            {CHIP_VALUES.map((v) => (
              <button key={v} onClick={() => setSelectedChip(v)}
                className={`relative w-11 h-11 rounded-full transition-all border-2 flex items-center justify-center ${selectedChip === v ? "scale-110 border-white shadow-lg" : "border-transparent opacity-35 hover:opacity-80"}`}
                style={{ backgroundColor: CHIP_COLORS[v] }}>
                <span className="text-white text-[9px] font-black">{v}</span>
                <div className="absolute inset-1 border border-dashed border-white/25 rounded-full pointer-events-none" />
              </button>
            ))}
          </div>

          <BettingBoard bets={bets} onPlaceBet={handlePlaceBet} disabled={state.phase !== "BETTING"} />

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white/[0.03] p-4 rounded-2xl border border-white/[0.05]">
              <p className="text-[9px] text-gray-600 font-black uppercase tracking-widest mb-1">Wagered</p>
              <p className="text-white font-mono font-bold text-lg">${totalBet.toLocaleString()}</p>
            </div>
            <div className="bg-emerald-950/40 p-4 rounded-2xl border border-emerald-800/30 text-right">
              <p className="text-[9px] text-emerald-600 font-black uppercase tracking-widest mb-1">Balance</p>
              <p className="text-emerald-400 font-mono font-bold text-lg">${balance.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}