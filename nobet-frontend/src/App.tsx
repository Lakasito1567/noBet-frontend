import { useState, useEffect } from 'react';
import api from './api/axios';

function App() {
  // --- ESTADOS DE USUARIO ---
  const [user, setUser] = useState<{ id: number, username: string, balance: number } | null>(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  
  // --- ESTADOS DE INTERFAZ ---
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

  // --- ESTADOS DE FORMULARIO Y JUEGO ---
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [email, setEmail] = useState(''); 
  const [betAmount, setBetAmount] = useState(100);
  const [gameResult, setGameResult] = useState<any>(null);

  // --- EFECTOS ---
  useEffect(() => {
    if (token) {
      fetchProfile();
      fetchLeaderboard();
    }
  }, [token]);

  // Sincronización Maestra: Lee la realidad de la base de datos
  const fetchProfile = async () => {
    try {
      const { data } = await api.get('/auth/profile'); 
      // Forzamos conversión a número para evitar NaN
      setUser({ ...data, balance: Number(data.balance) });
    } catch (err) {
      logout();
    }
  };

  const fetchLeaderboard = async () => {
    try {
      const { data } = await api.get('/users/leaderboard');
      setLeaderboard(data);
    } catch (err) {
      console.error("Error loading ranking");
    }
  };

  // --- ACCIONES DE JUEGO (HIT / STAND) ---
  const handleGameAction = async (action: 'hit' | 'stand') => {
    setLoading(true);
    try {
      const { data } = await api.post(`/games/blackjack/${action}`);
      setGameResult(data);
      
      // Si el juego terminó (won, lost, draw)
      if (data.status !== 'playing') {
        // SINCRONIZACIÓN FORZADA: Esperamos 200ms para dar tiempo a la DB y refrescamos
        setTimeout(async () => {
          await fetchProfile();
          fetchLeaderboard();
        }, 200);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || "Error en la jugada");
    } finally {
      setLoading(false);
    }
  };

  const handleStartGame = async () => {
    const currentBalance = user ? Number(user.balance) : 0;
    if (betAmount > currentBalance) {
      alert("Fondos insuficientes.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/games/blackjack/play', { bet: betAmount });
      setGameResult(data);
      
      // Actualización visual inmediata de la apuesta restada
      if (user) {
        setUser({ ...user, balance: Number(user.balance) - betAmount });
      }

      // Si el juego termina de inmediato (Blackjack natural)
      if (data.status !== 'playing') {
        setTimeout(fetchProfile, 200);
      }

      setIsModalOpen(false);
      fetchLeaderboard();
    } catch (err: any) {
      alert(err.response?.data?.message || "Error al iniciar");
    } finally {
      setLoading(false);
    }
  };

  // --- AUXILIO Y ACCESO ---
  const handleImPoor = async () => {
    try {
      const { data } = await api.post('/users/claim-charity');
      // Forzamos la actualización inmediata del balance tras la caridad
      setUser({ ...data, balance: Number(data.balance) });
      fetchLeaderboard();
      alert("Toma una moneda. No te la gastes de golpe.");
    } catch (err: any) { 
      alert("Acceso denegado al fondo de auxilio."); 
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/login', loginData);
      localStorage.setItem('token', data.access_token);
      setToken(data.access_token);
      setUser({ ...data.user, balance: Number(data.user.balance) });
    } catch (err: any) { alert("Error de autenticación"); }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/register', {
        username: loginData.username, email, password: loginData.password
      });
      localStorage.setItem('token', data.access_token);
      setToken(data.access_token);
      setUser({ ...data.user, balance: Number(data.user.balance) });
    } catch (err: any) { alert("Error en registro"); }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setGameResult(null);
    setIsMenuOpen(false);
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-nobet-dark flex items-center justify-center p-4">
        <div className="bg-nobet-card p-10 rounded-[2.5rem] border border-gray-800 w-full max-w-md shadow-2xl">
          <div className="flex flex-col items-center mb-10">
            <div className="w-14 h-14 bg-gradient-to-br from-nobet-green to-emerald-600 rounded-2xl flex items-center justify-center font-black text-2xl text-nobet-dark mb-4 shadow-lg shadow-emerald-500/20">NB</div>
            <h1 className="text-xl font-bold text-white tracking-[0.3em] uppercase italic">{isRegistering ? 'Registration' : 'Vault Access'}</h1>
          </div>
          <form onSubmit={isRegistering ? handleRegister : handleLogin} className="space-y-4">
            <input type="text" placeholder="User ID" required className="w-full bg-gray-900 border border-gray-800 p-4 rounded-xl text-white outline-none focus:border-nobet-green transition-all" onChange={e => setLoginData({...loginData, username: e.target.value})} />
            {isRegistering && <input type="email" placeholder="Email Address" required className="w-full bg-gray-900 border border-gray-800 p-4 rounded-xl text-white outline-none focus:border-nobet-green transition-all" onChange={e => setEmail(e.target.value)} />}
            <input type="password" placeholder="Passcode" required className="w-full bg-gray-900 border border-gray-800 p-4 rounded-xl text-white outline-none focus:border-nobet-green transition-all" onChange={e => setLoginData({...loginData, password: e.target.value})} />
            <button className="w-full bg-nobet-green py-4 rounded-xl text-nobet-dark font-black tracking-widest hover:bg-emerald-400 transition-all uppercase text-sm">{isRegistering ? 'Confirm Account' : 'Authenticate'}</button>
          </form>
          <button onClick={() => setIsRegistering(!isRegistering)} className="w-full mt-8 text-gray-500 hover:text-white text-[10px] font-bold transition-colors uppercase tracking-[0.2em]">{isRegistering ? 'Back to Login' : 'Request Access'}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-nobet-dark text-gray-200 font-sans selection:bg-nobet-green selection:text-nobet-dark">
      <header className="flex justify-between items-center px-10 py-5 border-b border-gray-800 sticky top-0 bg-nobet-dark/90 backdrop-blur-xl z-40">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-nobet-green rounded flex items-center justify-center font-bold text-nobet-dark text-xs">NB</div>
          <span className="text-lg font-black text-white uppercase tracking-tighter italic">No<span className="text-nobet-green">Bet</span></span>
        </div>
        <div className="flex items-center gap-6">
          
          {user && Number(user.balance) <= 0 && (
            <button onClick={handleImPoor} className="px-4 py-2 border border-yellow-600/30 bg-yellow-600/10 text-yellow-500 text-[9px] font-black uppercase tracking-[0.2em] rounded-lg hover:bg-yellow-600/20 transition-all animate-pulse">Soy Pobre</button>
          )}

          <div className="flex flex-col items-end">
            <span className="text-[9px] text-gray-500 font-black uppercase tracking-[0.3em]">Capital</span>
            <span className="text-nobet-green font-mono font-bold text-xl tracking-tighter">
              {user && !isNaN(Number(user.balance)) 
                ? Number(user.balance).toLocaleString('es-ES', { minimumFractionDigits: 2 }) 
                : '0,00'}
            </span>
          </div>

          <div className="relative">
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className={`h-11 w-11 flex items-center justify-center rounded-full border transition-all ${isMenuOpen ? 'border-nobet-green bg-nobet-green/10' : 'border-gray-800 hover:border-gray-600 shadow-xl'}`}>
              <div className="w-4 h-4 border-2 border-gray-400 rounded-full border-t-transparent"></div>
            </button>
            {isMenuOpen && (
              <div className="absolute right-0 mt-4 w-56 bg-nobet-card border border-gray-800 rounded-2xl shadow-2xl py-3 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-5 py-3 border-b border-gray-800/50 mb-2">
                  <p className="text-[9px] text-gray-500 font-black uppercase tracking-widest">Active Operator</p>
                  <p className="text-sm font-bold text-white truncate">{user?.username}</p>
                </div>
                <button onClick={logout} className="w-full text-left px-5 py-2.5 text-[11px] text-red-500 font-black hover:bg-red-500/10 transition-colors uppercase tracking-widest">Terminate Session</button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-10 py-16">
        <div className="grid lg:grid-cols-4 gap-12">
          <div className="lg:col-span-3 space-y-10">
            {gameResult && (
              <section className="animate-in slide-in-from-top-4 duration-500">
                <div className={`p-10 rounded-[3rem] border-2 mb-8 text-center transition-colors duration-500 ${gameResult.status === 'playing' ? 'border-gray-700 bg-gray-800/20' : gameResult.win ? 'border-nobet-green/20 bg-nobet-green/5' : gameResult.draw ? 'border-yellow-500/20 bg-yellow-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
                  <h2 className={`text-5xl font-black italic tracking-tighter uppercase mb-2 ${gameResult.status === 'playing' ? 'text-white' : gameResult.win ? 'text-nobet-green' : gameResult.draw ? 'text-yellow-500' : 'text-red-500'}`}>
                    {gameResult.status === 'playing' ? 'In Session' : gameResult.win ? 'Outcome: Win' : gameResult.draw ? 'Outcome: Push' : 'Outcome: Loss'}
                  </h2>
                  <p className="text-gray-500 text-xs font-bold uppercase tracking-[0.3em]">{gameResult.message}</p>
                </div>
                
                <div className="grid md:grid-cols-2 gap-8">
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
                  <div className="flex gap-4 mt-8 justify-center animate-in fade-in slide-in-from-bottom-2">
                    <button onClick={() => handleGameAction('hit')} disabled={loading} className="flex-1 max-w-[200px] bg-white text-black py-4 rounded-2xl font-black text-xs tracking-widest hover:bg-gray-200 transition-all uppercase">Hit</button>
                    <button onClick={() => handleGameAction('stand')} disabled={loading} className="flex-1 max-w-[200px] bg-nobet-green text-nobet-dark py-4 rounded-2xl font-black text-xs tracking-widest hover:bg-emerald-400 transition-all uppercase">Stand</button>
                  </div>
                )}
              </section>
            )}

            <div className="grid md:grid-cols-2 gap-8">
              <div className="bg-nobet-card border border-gray-800 p-12 rounded-[3.5rem] shadow-2xl hover:border-nobet-green/40 transition-all group relative overflow-hidden">
                <div className="relative z-10">
                  <h2 className="text-4xl font-black text-white mb-3 italic tracking-tighter uppercase">Blackjack</h2>
                  <p className="text-gray-500 text-[10px] mb-10 font-black uppercase tracking-[0.4em]">High Stakes Protocol</p>
                  <button onClick={() => setIsModalOpen(true)} className="w-full bg-nobet-green py-6 rounded-2xl text-nobet-dark font-black text-sm tracking-[0.2em] hover:bg-emerald-400 transition-all shadow-xl shadow-emerald-900/20 italic">INITIATE GAME</button>
                </div>
                <div className="absolute -right-6 -bottom-6 text-[12rem] font-black text-white/[0.02] italic select-none uppercase">21</div>
              </div>
              <div className="bg-nobet-card border border-gray-800 p-12 rounded-[3.5rem] opacity-20 grayscale pointer-events-none">
                <h2 className="text-4xl font-black text-white mb-3 italic tracking-tighter uppercase">Slots</h2>
                <p className="text-gray-500 text-[10px] mb-10 font-black uppercase tracking-[0.4em]">Offline</p>
                <button className="w-full bg-gray-800 py-6 rounded-2xl text-gray-500 font-black text-sm tracking-[0.2em]">LOCKED</button>
              </div>
            </div>
          </div>

          <aside className="lg:col-span-1 space-y-8">
            <div className="bg-nobet-card border border-gray-800 rounded-[2.5rem] p-10 shadow-2xl">
              <div className="flex items-center justify-between mb-10 border-b border-gray-800 pb-4">
                <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.3em]">Top Performers</h3>
                <div className="w-2 h-2 bg-nobet-green rounded-full shadow-[0_0_10px_#10b981]"></div>
              </div>
              <div className="space-y-4">
                {leaderboard.map((player, index) => (
                  <div key={index} className="flex items-center justify-between group">
                    <div className="flex items-center gap-4">
                      <span className={`font-mono text-[10px] ${index === 0 ? 'text-nobet-green' : 'text-gray-700'}`}>0{index + 1}</span>
                      <span className="text-sm font-bold text-gray-400 group-hover:text-white transition-colors tracking-tight">{player.username}</span>
                    </div>
                    <span className="text-xs font-mono font-black text-white italic">{Number(player.balance).toLocaleString('es-ES')}</span>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/98 backdrop-blur-2xl flex items-center justify-center p-4 z-50">
          <div className="bg-nobet-card border border-gray-800 w-full max-w-sm rounded-[3.5rem] p-14 shadow-3xl animate-in zoom-in-95 duration-200">
            <h2 className="text-xs font-black text-gray-500 text-center uppercase tracking-[0.5em] mb-12 italic tracking-widest">Bet Allocation</h2>
            <div className="space-y-10">
              <div className="relative border-b-2 border-gray-800 focus-within:border-nobet-green transition-all pb-4">
                <input type="number" value={betAmount} onChange={e => setBetAmount(Math.max(1, parseInt(e.target.value) || 0))} className="w-full bg-transparent text-center text-6xl font-black text-nobet-green outline-none" />
              </div>
              <div className="flex justify-center gap-2">
                {[100, 500, 1000].map(v => (
                  <button key={v} onClick={() => setBetAmount(prev => prev + v)} className="flex-1 py-2 rounded-lg text-[9px] font-black border border-gray-800 text-gray-500 hover:text-white transition-all uppercase tracking-widest">+{v}</button>
                ))}
              </div>
              <div className="flex flex-col gap-4 pt-10">
                <button onClick={handleStartGame} disabled={loading} className="w-full bg-nobet-green py-5 rounded-2xl text-nobet-dark font-black text-xs tracking-[0.3em] hover:bg-emerald-400 transition-all uppercase">{loading ? 'Processing...' : 'Authorize Bet'}</button>
                <button onClick={() => setIsModalOpen(false)} className="w-full py-2 text-gray-600 font-bold text-[9px] tracking-widest hover:text-red-500 transition-colors uppercase">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;