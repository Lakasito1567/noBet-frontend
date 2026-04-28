import { useState, useEffect } from 'react';
import api from './api/axios';

function App() {
  // --- ESTADOS DE USUARIO ---
  const [user, setUser] = useState<{ username: string, balance: number } | null>(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  
  // --- ESTADOS DE FORMULARIO ---
  const [isRegistering, setIsRegistering] = useState(false);
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [email, setEmail] = useState(''); 

  // --- ESTADOS DE JUEGO ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [betAmount, setBetAmount] = useState(100);
  const [gameResult, setGameResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // 1. Cargar perfil si ya hay un token guardado
  useEffect(() => {
    if (token) fetchProfile();
  }, [token]);

  const fetchProfile = async () => {
    try {
      // Nota: Asegúrate de tener esta ruta en tu auth.controller del backend
      const { data } = await api.get('/auth/profile'); 
      setUser(data);
    } catch (err) {
      logout();
    }
  };

  // 2. Lógica de Acceso (Login / Registro)
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/login', loginData);
      localStorage.setItem('token', data.access_token);
      setToken(data.access_token);
      setUser(data.user); // El backend devuelve el objeto user en el login
    } catch (err: any) {
      alert(err.response?.data?.message || "Error al iniciar sesión");
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/register', {
        username: loginData.username,
        email: email,
        password: loginData.password
      });
      localStorage.setItem('token', data.access_token);
      setToken(data.access_token);
      setUser(data.user);
    } catch (err: any) {
      alert(err.response?.data?.message || "Error en el registro");
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setGameResult(null);
  };

  // 3. Lógica del Juego
  const handleStartGame = async () => {
    if (betAmount > (user?.balance || 0)) {
      alert("No tienes suficiente saldo para esta apuesta");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/games/blackjack/play', { bet: betAmount });
      setGameResult(data);
      // Actualizamos el balance local con el valor que devuelve el servidor
      if (user) setUser({ ...user, balance: data.newBalance });
      setIsModalOpen(false);
    } catch (err: any) {
      alert(err.response?.data?.message || "Error en el servidor");
    } finally {
      setLoading(false);
    }
  };

  // --- VISTA DE ACCESO (LOGIN / REGISTRO) ---
  if (!token) {
    return (
      <div className="min-h-screen bg-nobet-dark flex items-center justify-center p-4">
        <div className="bg-nobet-card p-8 rounded-3xl border border-gray-800 w-full max-w-md shadow-2xl animate-in fade-in zoom-in duration-300">
          <div className="flex flex-col items-center mb-8">
            <div className="w-12 h-12 bg-nobet-green rounded-xl flex items-center justify-center font-black text-2xl text-nobet-dark mb-4 shadow-[0_0_20px_rgba(16,185,129,0.3)]">N</div>
            <h1 className="text-3xl font-black text-white italic tracking-tight">
              {isRegistering ? 'CREAR CUENTA' : 'NOBET LOGIN'}
            </h1>
          </div>

          <form onSubmit={isRegistering ? handleRegister : handleLogin} className="space-y-4">
            <input 
              type="text" placeholder="Usuario" required
              className="w-full bg-gray-900 border border-gray-800 p-4 rounded-xl text-white outline-none focus:border-nobet-green transition-all"
              onChange={e => setLoginData({...loginData, username: e.target.value})}
            />
            
            {isRegistering && (
              <input 
                type="email" placeholder="Email" required
                className="w-full bg-gray-900 border border-gray-800 p-4 rounded-xl text-white outline-none focus:border-nobet-green transition-all"
                onChange={e => setEmail(e.target.value)}
              />
            )}

            <input 
              type="password" placeholder="Contraseña" required
              className="w-full bg-gray-900 border border-gray-800 p-4 rounded-xl text-white outline-none focus:border-nobet-green transition-all"
              onChange={e => setLoginData({...loginData, password: e.target.value})}
            />

            <button className="w-full bg-nobet-green py-4 rounded-xl text-nobet-dark font-black hover:bg-emerald-400 transition-all transform active:scale-95">
              {isRegistering ? 'REGISTRARSE' : 'ENTRAR'}
            </button>
          </form>

          <button 
            onClick={() => setIsRegistering(!isRegistering)}
            className="w-full mt-6 text-gray-500 hover:text-nobet-green text-sm font-bold transition-colors"
          >
            {isRegistering ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate'}
          </button>
        </div>
      </div>
    );
  }

  // --- VISTA PRINCIPAL (LOBBY) ---
  return (
    <div className="min-h-screen bg-nobet-dark text-gray-200 font-sans">
      {/* NAVBAR */}
      <header className="flex justify-between items-center p-6 border-b border-gray-800 sticky top-0 bg-nobet-dark/80 backdrop-blur-md z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-nobet-green rounded flex items-center justify-center font-bold text-nobet-dark">N</div>
          <span className="text-xl font-black text-nobet-green uppercase italic tracking-tighter">NoBet</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-gray-900 border border-gray-800 px-4 py-2 rounded-full flex items-center gap-2 shadow-inner">
            <span className="text-nobet-green font-black text-lg">
              💰 {user ? Number(user.balance).toLocaleString('es-ES', { minimumFractionDigits: 2 }) : '0,00'}
            </span>
          </div>
          <button onClick={logout} className="text-gray-500 hover:text-white font-bold text-sm uppercase tracking-widest transition-colors">Salir</button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12">
        {/* RESULTADO DE LA ÚLTIMA JUGADA */}
        {gameResult && (
          <section className="mb-12 animate-in fade-in slide-in-from-top duration-500">
            <div className={`p-6 rounded-3xl border-2 mb-6 text-center font-black text-3xl uppercase shadow-lg ${gameResult.message.includes('Ganaste') ? 'border-nobet-green bg-nobet-green/10 text-nobet-green shadow-emerald-900/20' : 'border-red-500/50 bg-red-500/10 text-red-500 shadow-red-900/20'}`}>
              {gameResult.message}
            </div>
            
            <div className="grid grid-cols-2 gap-6">
              <div className="bg-nobet-card p-8 rounded-[2rem] border border-gray-800 shadow-xl">
                <p className="text-gray-500 text-xs font-black uppercase mb-6 tracking-widest">Tus Cartas ({gameResult.player.score})</p>
                <div className="flex gap-3 flex-wrap">
                  {gameResult.player.hand.map((c: any, i: number) => (
                    <div key={i} className="bg-white text-black p-4 rounded-xl w-16 h-24 flex flex-col items-center justify-between border-b-4 border-gray-300 shadow-md transform hover:-translate-y-1 transition-transform">
                      <span className="text-lg self-start font-black leading-none">{c.value}</span>
                      <span className="text-3xl">{c.suit}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-nobet-card p-8 rounded-[2rem] border border-gray-800 shadow-xl">
                <p className="text-gray-500 text-xs font-black uppercase mb-6 tracking-widest">Crupier ({gameResult.dealer.score})</p>
                <div className="flex gap-3 flex-wrap opacity-90">
                  {gameResult.dealer.hand.map((c: any, i: number) => (
                    <div key={i} className="bg-gray-100 text-black p-4 rounded-xl w-16 h-24 flex flex-col items-center justify-between border-b-4 border-gray-400 shadow-md">
                      <span className="text-lg self-start font-black leading-none">{c.value}</span>
                      <span className="text-3xl">{c.suit}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* LOBBY DE JUEGOS */}
        <div className="grid md:grid-cols-2 gap-8 max-w-3xl mx-auto">
          <div className="bg-nobet-card border border-gray-800 p-10 rounded-[3rem] flex flex-col items-center shadow-2xl hover:border-nobet-green/40 transition-all group">
            <div className="text-8xl mb-8 group-hover:scale-110 transition-transform">🃏</div>
            <h2 className="text-3xl font-black text-white mb-2 italic">BLACKJACK</h2>
            <p className="text-gray-500 text-center mb-10 font-medium">Reta a la casa. Sin límites de apuesta.</p>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="w-full bg-nobet-green py-5 rounded-2xl text-nobet-dark font-black text-xl hover:bg-emerald-400 shadow-[0_10px_20px_rgba(16,185,129,0.2)] transition-all"
            >
              JUGAR AHORA
            </button>
          </div>
          
          <div className="bg-nobet-card border border-gray-800 p-10 rounded-[3rem] flex flex-col items-center opacity-40 grayscale pointer-events-none">
            <div className="text-8xl mb-8">🎰</div>
            <h2 className="text-3xl font-black text-white mb-2 italic">SLOTS</h2>
            <p className="text-gray-500 text-center mb-10">Mantenimiento...</p>
            <button className="w-full bg-gray-800 py-5 rounded-2xl text-gray-500 font-black text-xl">BLOQUEADO</button>
          </div>
        </div>
      </main>

      {/* MODAL DE APUESTA */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/95 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-nobet-card border border-gray-700 w-full max-w-md rounded-[3rem] p-10 shadow-3xl animate-in zoom-in-95">
            <h2 className="text-2xl font-black text-white text-center mb-8 italic tracking-widest uppercase">Tu Apuesta</h2>
            
            <div className="space-y-8">
              <div className="relative">
                <input 
                  type="number" value={betAmount}
                  onChange={e => setBetAmount(Math.max(1, parseInt(e.target.value) || 0))}
                  className="w-full bg-gray-900 border-2 border-gray-800 rounded-3xl py-8 px-4 text-center text-5xl font-black text-nobet-green outline-none focus:border-nobet-green transition-all shadow-inner"
                />
                <div className="absolute top-2 left-4 text-[10px] font-bold text-gray-600 uppercase tracking-tighter">Monto (🪙)</div>
              </div>
              
              <div className="flex gap-2">
                {[100, 500, 1000].map(v => (
                  <button key={v} onClick={() => setBetAmount(prev => prev + v)} className="flex-1 bg-gray-800 py-3 rounded-xl text-xs font-black hover:bg-gray-700 transition-colors border border-gray-700 text-gray-300">+{v}</button>
                ))}
              </div>

              <div className="flex gap-4 pt-4">
                <button onClick={() => setIsModalOpen(false)} className="flex-1 py-5 text-gray-500 font-black hover:text-white transition-colors">CANCELAR</button>
                <button 
                  onClick={handleStartGame} 
                  disabled={loading}
                  className="flex-1 bg-nobet-green py-5 rounded-2xl text-nobet-dark font-black text-lg hover:bg-emerald-400 disabled:opacity-50 shadow-lg shadow-emerald-900/30 transition-all"
                >
                  {loading ? 'PROCESANDO...' : 'CONFIRMAR'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;