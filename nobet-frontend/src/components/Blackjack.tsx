import { useState } from 'react';
import api from '../api/axios';

interface BlackjackProps {
  balance: number;
  onBalanceUpdate: () => void;
  autoOpen?: boolean; // Añadimos la propiedad opcional
}

export default function Blackjack({ balance, onBalanceUpdate, autoOpen = false }: BlackjackProps) {
  // Inicializamos el modal abierto si autoOpen viene en true
  const [isModalOpen, setIsModalOpen] = useState(autoOpen);
  const [loading, setLoading] = useState(false);
  const [betAmount, setBetAmount] = useState(100);
  const [gameResult, setGameResult] = useState<any>(null);

  const handleStartGame = async () => {
    if (betAmount > balance) {
      alert("Fondos insuficientes.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/games/blackjack/play', { bet: betAmount });
      setGameResult(data);
      setIsModalOpen(false);
      onBalanceUpdate(); // Refrescar perfil tras apostar
    } catch (err: any) {
      alert(err.response?.data?.message || "Error al iniciar");
    } finally {
      setLoading(false);
    }
  };

  const handleGameAction = async (action: 'hit' | 'stand') => {
    setLoading(true);
    try {
      const { data } = await api.post(`/games/blackjack/${action}`);
      setGameResult(data);
      if (data.status !== 'playing') {
        setTimeout(onBalanceUpdate, 200); // Refrescar perfil al terminar
      }
    } catch (err: any) {
      alert("Error en la jugada");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-10">
      {gameResult && (
        <section className="animate-in slide-in-from-top-4 duration-500">
          <div className={`p-10 rounded-[3rem] border-2 mb-8 text-center transition-colors duration-500 ${gameResult.status === 'playing' ? 'border-gray-700 bg-gray-800/20' : gameResult.win ? 'border-nobet-green/20 bg-nobet-green/5' : gameResult.draw ? 'border-yellow-500/20 bg-yellow-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
            <h2 className={`text-5xl font-black italic tracking-tighter uppercase mb-2 ${gameResult.status === 'playing' ? 'text-white' : gameResult.win ? 'text-nobet-green' : gameResult.draw ? 'text-yellow-500' : 'text-red-500'}`}>
              {gameResult.status === 'playing' ? 'In Session' : gameResult.win ? 'Outcome: Win' : gameResult.draw ? 'Outcome: Push' : 'Outcome: Loss'}
            </h2>
            <p className="text-gray-500 text-xs font-bold uppercase tracking-[0.3em]">{gameResult.message}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Jugador */}
            <div className="bg-nobet-card p-10 rounded-[3rem] border border-gray-800 shadow-2xl">
              <div className="flex justify-between items-center mb-8 border-b border-gray-800 pb-4">
                <span className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Player Hand</span>
                <span className="text-xl font-mono font-bold text-white">{gameResult.playerScore}</span>
              </div>
              <div className="flex gap-4 flex-wrap justify-center">
                {gameResult.playerHand.map((c: any, i: number) => (
                  <div key={i} className="bg-white text-black p-5 rounded-2xl w-20 h-28 flex flex-col items-center justify-between shadow-2xl border-b-[6px] border-gray-300 transform hover:-translate-y-2 transition-transform">
                    <span className="text-lg self-start font-black">{c.value}</span>
                    <span className="text-4xl">{c.suit}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Dealer */}
            <div className="bg-nobet-card p-10 rounded-[3rem] border border-gray-800 shadow-2xl">
              <div className="flex justify-between items-center mb-8 border-b border-gray-800 pb-4">
                <span className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Dealer Hand</span>
                <span className="text-xl font-mono font-bold text-white">{gameResult.status === 'playing' ? '?' : gameResult.dealerScore}</span>
              </div>
              <div className="flex gap-4 flex-wrap justify-center">
                {gameResult.dealerHand.map((c: any, i: number) => (
                  <div key={i} className="bg-gray-100 text-black p-5 rounded-2xl w-20 h-28 flex flex-col items-center justify-between border-b-[6px] border-gray-400">
                    <span className="text-lg self-start font-black">{c.value}</span>
                    <span className="text-4xl">{c.suit}</span>
                  </div>
                ))}
                {gameResult.status === 'playing' && (
                  <div className="bg-gray-900 border-2 border-dashed border-gray-700 rounded-2xl w-20 h-28 flex items-center justify-center">
                    <span className="text-gray-700 text-3xl font-black">?</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {gameResult.status === 'playing' && (
            <div className="flex gap-4 mt-8 justify-center">
              <button onClick={() => handleGameAction('hit')} disabled={loading} className="flex-1 max-w-[200px] bg-white text-black py-4 rounded-2xl font-black text-xs tracking-widest hover:bg-gray-200 transition-all uppercase">Hit</button>
              <button onClick={() => handleGameAction('stand')} disabled={loading} className="flex-1 max-w-[200px] bg-nobet-green text-nobet-dark py-4 rounded-2xl font-black text-xs tracking-widest hover:bg-emerald-400 transition-all uppercase">Stand</button>
            </div>
          )}
        </section>
      )}

      {/* Lobby Blackjack (Sólo visible si cierras el modal sin apostar o si no estás en la pestaña individual) */}
      <div className="grid md:grid-cols-2 gap-8">
        <div className="bg-nobet-card border border-gray-800 p-12 rounded-[3.5rem] shadow-2xl hover:border-nobet-green/40 transition-all group relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-4xl font-black text-white mb-3 italic tracking-tighter uppercase">Blackjack</h2>
            <p className="text-gray-500 text-[10px] mb-10 font-black uppercase tracking-[0.4em]">High Stakes Protocol</p>
            <button onClick={() => setIsModalOpen(true)} className="w-full bg-nobet-green py-6 rounded-2xl text-nobet-dark font-black text-sm tracking-[0.2em] hover:bg-emerald-400 transition-all shadow-xl italic">INITIATE GAME</button>
          </div>
          <div className="absolute -right-6 -bottom-6 text-[12rem] font-black text-white/[0.02] italic select-none uppercase">21</div>
        </div>
        <div className="bg-nobet-card border border-gray-800 p-12 rounded-[3.5rem] opacity-20 grayscale pointer-events-none">
          <h2 className="text-4xl font-black text-white mb-3 italic tracking-tighter uppercase">Slots</h2>
          <p className="text-gray-500 text-[10px] mb-10 font-black uppercase tracking-[0.4em]">Offline</p>
          <button className="w-full bg-gray-800 py-6 rounded-2xl text-gray-500 font-black text-sm tracking-[0.2em]">LOCKED</button>
        </div>
      </div>

      {/* Modal Apuesta */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/98 backdrop-blur-2xl flex items-center justify-center p-4 z-50">
          <div className="bg-nobet-card border border-gray-800 w-full max-w-sm rounded-[3.5rem] p-14 shadow-3xl">
            <h2 className="text-xs font-black text-gray-500 text-center uppercase tracking-[0.5em] mb-12 italic">Bet Allocation</h2>
            <input type="number" value={betAmount} onChange={e => setBetAmount(Math.max(1, parseInt(e.target.value) || 0))} className="w-full bg-transparent text-center text-6xl font-black text-nobet-green outline-none border-b-2 border-gray-800 mb-10" />
            <div className="flex flex-col gap-4">
              <button onClick={handleStartGame} disabled={loading} className="w-full bg-nobet-green py-5 rounded-2xl text-nobet-dark font-black text-xs tracking-[0.3em] hover:bg-emerald-400 transition-all uppercase">Authorize Bet</button>
              <button onClick={() => setIsModalOpen(false)} className="w-full py-2 text-gray-600 font-bold text-[9px] tracking-widest hover:text-red-500 transition-colors uppercase">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}