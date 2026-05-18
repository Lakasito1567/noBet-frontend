import { useState, useEffect, useRef } from 'react';
import api from '../api/axios';

interface DiceProps {
  balance: number;
  onBalanceUpdate: () => void;
}

export default function Dice({ balance, onBalanceUpdate }: DiceProps) {
  // --- ESTADOS PRINCIPALES ---
  const [betAmount, setBetAmount] = useState<number>(1.25);
  const [target, setTarget] = useState<number>(50); // Valor del slider (0-100)
  const [condition, setCondition] = useState<'over' | 'under'>('over');
  const [isRolling, setIsRolling] = useState(false);
  
  // --- HISTORIAL Y ESTADÍSTICAS ---
  const [history, setHistory] = useState<number[]>([]);
  const [stats, setStats] = useState({ wins: 0, losses: 0, wagered: 0, profit: 0 });
  
  // --- AUTO-BET ---
  const [isAutoActive, setIsAutoActive] = useState(false);
  const autoIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // --- CÁLCULOS MATEMÁTICOS ---
  const houseEdge = 1.0; // 1% de ventaja de la casa
  const winChance = condition === 'over' ? 100 - target : target;
  const multiplier = winChance > 0 ? (100 - houseEdge) / winChance : 0;

  // --- LÓGICA DE JUEGO CONECTADA AL BACKEND ---
  const handleRoll = async () => {
    // Sincronización crítica: Si los fondos bajan del coste de la ficha, cancela el auto-bet
    if (betAmount > balance) {
      alert("Fondos insuficientes");
      setIsAutoActive(false);
      return;
    }
    setIsRolling(true);

    try {
      const { data } = await api.post('/games/dice/roll', { 
        bet: betAmount, 
        target, 
        condition 
      });
      
      const serverRoll = data.roll;
      const isWin = data.isWin;
      const profit = data.profit;
      
      setHistory(prev => [serverRoll, ...prev].slice(0, 15));
      setStats(prev => ({
        wins: prev.wins + (isWin ? 1 : 0),
        losses: prev.losses + (isWin ? 0 : 1),
        wagered: prev.wagered + betAmount,
        profit: prev.profit + profit
      }));
      
      onBalanceUpdate(); 
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || "Error en la tirada";
      alert(errorMsg);
      setIsAutoActive(false); // Detiene el autobet si el servidor reporta error de balance
    } finally {
      setIsRolling(false);
    }
  };

  // --- CONTROL DE AUTO-BET ---
  useEffect(() => {
    if (isAutoActive) {
      autoIntervalRef.current = setInterval(() => {
        handleRoll();
      }, 1000); 
    } else if (autoIntervalRef.current) {
      clearInterval(autoIntervalRef.current);
    }
    return () => { if (autoIntervalRef.current) clearInterval(autoIntervalRef.current); };
  }, [isAutoActive, betAmount, target, condition, balance]);

  return (
    <div className="space-y-6">
      
      {/* HEADER: APUESTA Y BALANCE */}
      <div className="grid grid-cols-2 gap-6 bg-nobet-card p-6 rounded-[2rem] border border-gray-800 shadow-xl">
        <div className="bg-gray-900 rounded-xl p-4 border border-gray-800 focus-within:border-nobet-green transition-colors">
          <label className="text-[10px] text-gray-500 font-black uppercase tracking-widest block mb-2">Bet Amount</label>
          <div className="flex items-center justify-between">
            <input 
              type="number" 
              value={betAmount} 
              onChange={e => setBetAmount(Number(e.target.value))}
              className="bg-transparent text-white font-mono font-bold text-lg outline-none w-full"
            />
            <span className="w-6 h-6 bg-nobet-green rounded-full flex items-center justify-center text-nobet-dark font-black text-xs">$</span>
          </div>
        </div>
        
        <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
          <label className="text-[10px] text-gray-500 font-black uppercase tracking-widest block mb-2">Balance</label>
          <div className="flex items-center justify-between h-7">
            <span className="text-white font-mono font-bold text-lg">${balance.toLocaleString('es-ES', { minimumFractionDigits: 2 })}</span>
            <span className="w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center text-nobet-dark font-black text-xs">B</span>
          </div>
        </div>
      </div>

      {/* HISTORIAL DE TIRADAS RECIENTES */}
      <div className="flex gap-2 overflow-hidden bg-nobet-card p-4 rounded-[1.5rem] border border-gray-800">
        {history.length === 0 && <span className="text-xs text-gray-600 font-bold italic">No recent rolls...</span>}
        {history.map((roll, i) => {
          const isWin = condition === 'over' ? roll > target : roll < target;
          return (
            <div key={i} className={`min-w-[60px] text-center py-1.5 rounded-lg text-xs font-mono font-black ${isWin ? 'bg-nobet-green text-nobet-dark' : 'bg-gray-800 text-gray-400'}`}>
              {roll.toFixed(2)}
            </div>
          );
        })}
      </div>

      {/* ÁREA PRINCIPAL (SLIDER + STATS) */}
      <div className="grid lg:grid-cols-3 gap-6">
        
        <div className="lg:col-span-2 bg-nobet-card p-10 rounded-[3rem] border border-gray-800 shadow-2xl relative flex flex-col justify-between min-h-[400px]">
          
          {/* SLIDER VISUAL */}
          <div className="flex-1 flex flex-col justify-center px-4">
            <div className="relative w-full h-4 bg-gray-800 rounded-full">
              <div 
                className="absolute h-full bg-nobet-green rounded-full opacity-80"
                style={{ 
                  left: condition === 'over' ? `${target}%` : '0%', 
                  width: condition === 'over' ? `${100 - target}%` : `${target}%` 
                }}
              />
              <input 
                type="range" 
                min="2" max="98" step="1" 
                value={target} 
                onChange={(e) => setTarget(Number(e.target.value))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div 
                className="absolute top-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-xl shadow-lg border-4 border-gray-900 flex items-center justify-center z-0 transition-all"
                style={{ left: `calc(${target}% - 20px)` }}
              >
                <div className="w-1 h-4 bg-gray-300 rounded-full" />
              </div>
            </div>
            <div className="flex justify-between mt-6 text-gray-500 font-mono text-xs font-bold">
              <span>0</span><span>25</span><span>50</span><span>75</span><span>100</span>
            </div>
          </div>

          {/* INPUTS INFERIORES */}
          <div className="grid grid-cols-3 gap-4 bg-gray-900 p-4 rounded-2xl border border-gray-800 mt-10">
            <div>
              <label className="text-[9px] text-gray-500 font-black uppercase tracking-widest mb-1 block">Multiplier</label>
              <div className="bg-nobet-dark p-3 rounded-lg flex justify-between font-mono font-bold text-sm text-white">
                <span>{multiplier.toFixed(4)}</span> <span className="text-gray-600">X</span>
              </div>
            </div>
            <div>
              <label className="text-[9px] text-gray-500 font-black uppercase tracking-widest mb-1 flex justify-between">
                <span>Roll {condition}</span>
                <button onClick={() => setCondition(c => c === 'over' ? 'under' : 'over')} className="hover:text-nobet-green transition-colors text-xs font-mono">SWAP</button>
              </label>
              <div className="bg-nobet-dark p-3 rounded-lg flex justify-between font-mono font-bold text-sm text-white">
                <span>{target.toFixed(2)}</span> <span className="text-gray-600">RESET</span>
              </div>
            </div>
            <div>
              <label className="text-[9px] text-gray-500 font-black uppercase tracking-widest mb-1 block">Win Chance</label>
              <div className="bg-nobet-dark p-3 rounded-lg flex justify-between font-mono font-bold text-sm text-white">
                <span>{winChance.toFixed(4)}</span> <span className="text-gray-600">%</span>
              </div>
            </div>
          </div>

          {/* BOTONES DE ACCIÓN COMPACTOS */}
          <div className="flex gap-4 mt-6">
            <button 
              onClick={() => setIsAutoActive(!isAutoActive)}
              className={`flex-1 py-4 rounded-2xl font-black text-xs tracking-widest transition-all uppercase ${isAutoActive ? 'bg-red-500/20 text-red-500 border border-red-500/50' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
            >
              {isAutoActive ? 'Stop Auto' : 'Auto Bet'}
            </button>
            <button 
              onClick={handleRoll}
              disabled={isRolling || isAutoActive}
              className="flex-[2] bg-nobet-green py-4 rounded-2xl text-nobet-dark font-black text-sm tracking-[0.2em] hover:bg-emerald-400 transition-all shadow-xl font-sans uppercase disabled:opacity-50"
            >
              Roll Dice
            </button>
          </div>
        </div>

        {/* PANEL DE ESTADÍSTICAS EN VIVO */}
        <div className="bg-nobet-card p-8 rounded-[3rem] border border-gray-800 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-gray-800 pb-4 mb-6">
              <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest">
                Live Stats
              </h3>
              <button onClick={() => setStats({wins:0, losses:0, wagered:0, profit:0})} className="text-[10px] text-gray-600 hover:text-white transition-colors uppercase font-bold tracking-wider">Clear</button>
            </div>
            
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">Profit</p>
                <p className={`font-mono font-black text-lg ${stats.profit >= 0 ? 'text-nobet-green' : 'text-red-500'}`}>
                  {stats.profit >= 0 ? '+' : ''}${stats.profit.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">Wins</p>
                <p className="font-mono font-black text-lg text-white">{stats.wins}</p>
              </div>
              <div>
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">Wagered</p>
                <p className="font-mono font-black text-sm text-gray-300">${stats.wagered.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">Losses</p>
                <p className="font-mono font-black text-lg text-red-500">{stats.losses}</p>
              </div>
            </div>
          </div>

          <div className="mt-6 p-4 bg-gray-900/50 rounded-xl border border-gray-800/80 text-center">
            <span className="text-[9px] text-gray-600 font-black uppercase tracking-widest">System Engine Running</span>
          </div>
        </div>

      </div>
    </div>
  );
}