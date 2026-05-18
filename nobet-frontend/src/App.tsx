import { useState, useEffect } from 'react';
import api from './api/axios';
import Roulette from './components/Roulette';
import Blackjack from './components/Blackjack';
import Dice from './components/Dice'; 

function App() {
  // --- ESTADOS DE USUARIO ---
  const [user, setUser] = useState<{ id: number, username: string, balance: number } | null>(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [leaderboardType, setLeaderboardType] = useState<'global' | 'friends'>('global');
  
  // --- ESTADOS DE INTERFAZ ---
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [email, setEmail] = useState('');
  const [friendUsername, setFriendUsername] = useState('');
  const [friendRequests, setFriendRequests] = useState<any[]>([]);

  const currentView = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('view') : null;
  const isBlackjackTab = currentView === 'blackjack';
  const isDiceTab = currentView === 'dice'; 

  // --- EFECTOS ---
  useEffect(() => {
    if (token) {
      fetchProfile();
      fetchLeaderboard(leaderboardType);
    }
  }, [token, leaderboardType]);

  useEffect(() => {
    if (token) {
      fetchProfile();
      fetchLeaderboard(leaderboardType);
      fetchFriendRequests();
    }
  }, [token, leaderboardType]);

  const fetchProfile = async () => {
    try {
      const { data } = await api.get('/auth/profile'); 
      setUser({ ...data, balance: Number(data.balance) });
    } catch (err) { logout(); }
  };

  const fetchLeaderboard = async (type: 'global' | 'friends') => {
    try {
      const endpoint = type === 'global' ? '/users/leaderboard' : '/users/leaderboard/friends';
      const { data } = await api.get(endpoint);
      setLeaderboard(data);
    } catch (err) { console.error("Error loading ranking"); }
  };

  const fetchFriendRequests = async () => {
    try {
      const { data } = await api.get('/users/friend-requests');
      setFriendRequests(data);
    } catch (err) {
      console.error('Error loading friend requests');
    }
  };

  const handleImPoor = async () => {
    try {
      const { data } = await api.post('/users/claim-charity');
      setUser({ ...data, balance: Number(data.balance) });
      fetchLeaderboard(leaderboardType);
    } catch (err) { alert("Acceso denegado."); }
  };

  const handleAddFriend = async () => {
    if (!friendUsername.trim()) return;

    try {
      await api.post('/users/friend-request', {
        username: friendUsername.trim(),
      });

      alert('Solicitud enviada');
      setFriendUsername('');

      if (leaderboardType === 'friends') {
        fetchLeaderboard('friends');
      }
    } catch (err: any) {
      alert(
        err?.response?.data?.message ||
        'No se pudo agregar al amigo'
      );
    }
  };

  const handleAcceptRequest = async (requestId: number) => {
    try {
      await api.post('/users/friend-request/accept', {
        requestId,
      });

      alert('Solicitud aceptada');
      fetchFriendRequests();
      fetchLeaderboard('friends');
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Error aceptando solicitud');
    }
  };

  const handleRejectRequest = async (requestId: number) => {
    try {
      await api.post('/users/friend-request/reject', {
        requestId,
      });

      alert('Solicitud rechazada');
      fetchFriendRequests();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Error rechazando solicitud');
    }
  };

  const handleRemoveFriend = async (friendId: number) => {
    try {
      await api.post('/users/remove-friend', {
        friendId,
      });

      alert('Amigo eliminado');

      fetchLeaderboard('friends');
    } catch (err: any) {
      alert(
        err?.response?.data?.message ||
        'No se pudo eliminar amigo'
      );
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/login', loginData);
      localStorage.setItem('token', data.access_token);
      setToken(data.access_token);
      setUser({ ...data.user, balance: Number(data.user.balance) });
    } catch (err) { alert("Error de autenticación"); }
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
    } catch (err) { alert("Error en registro"); }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setIsMenuOpen(false);
  };



  // --- RENDERIZADO DE ACCESO ---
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

  // --- DASHBOARD PRINCIPAL ---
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
              {user ? Number(user.balance).toLocaleString('es-ES', { minimumFractionDigits: 2 }) : '0.00'}
            </span>
          </div>
          <div className="relative">
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="h-11 w-11 flex items-center justify-center rounded-full border border-gray-800 hover:border-nobet-green transition-all">
               <div className="w-4 h-4 border-2 border-gray-400 rounded-full border-t-transparent"></div>
            </button>
            {isMenuOpen && (
              <div className="absolute right-0 mt-4 w-72 bg-nobet-card border border-gray-800 rounded-2xl shadow-2xl py-3 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-5 py-3 border-b border-gray-800/50 mb-2">
                  <p className="text-[9px] text-gray-500 font-black uppercase tracking-widest">Active Operator</p>
                  <p className="text-sm font-bold text-white truncate">{user?.username}</p>
                </div>
                <div className="px-5 py-3 border-t border-gray-800/50 mt-2">
                  <p className="text-[9px] text-gray-500 font-black uppercase tracking-widest mb-3">
                    Añadir amigo
                  </p>

                  <input
                    type="text"
                    placeholder="Username"
                    value={friendUsername}
                    onChange={(e) => setFriendUsername(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddFriend()}
                    className="w-full bg-gray-900 border border-gray-800 p-3 rounded-xl text-white text-xs outline-none focus:border-nobet-green transition-all"
                  />

                  <button
                    onClick={handleAddFriend}
                    className="w-full mt-3 bg-nobet-green py-3 rounded-xl text-nobet-dark font-black text-[10px] uppercase tracking-widest hover:bg-emerald-400 transition-all"
                  >
                    Agregar amigo
                  </button>
                </div>
                <div className="px-5 py-3 border-t border-gray-800/50 mt-2">
                  <p className="text-[9px] text-gray-500 font-black uppercase tracking-widest mb-3">
                    Solicitudes
                  </p>

                  {friendRequests.length === 0 ? (
                    <p className="text-xs text-gray-600">No tienes solicitudes</p>
                  ) : (
                    <div className="space-y-3">
                      {friendRequests.map((request) => (
                        <div
                          key={request.id}
                          className="bg-gray-900 border border-gray-800 rounded-xl p-3"
                        >
                          <p className="text-xs text-white mb-3">
                            {request.sender.username}
                          </p>

                          <div className="flex gap-2">
                            <button
                              onClick={() => handleAcceptRequest(request.id)}
                              className="flex-1 bg-nobet-green py-2 rounded-lg text-nobet-dark text-[9px] font-black uppercase"
                            >
                              Aceptar
                            </button>

                            <button
                              onClick={() => handleRejectRequest(request.id)}
                              className="flex-1 bg-red-500/20 text-red-400 py-2 rounded-lg text-[9px] font-black uppercase"
                            >
                              Rechazar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <button onClick={logout} className="w-full text-left px-5 py-2.5 text-[11px] text-red-500 font-black hover:bg-red-500/10 transition-colors uppercase tracking-widest">Terminate Session</button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-10 py-16">
        <div className="grid lg:grid-cols-4 gap-12">
          <div className="lg:col-span-3 space-y-20">
            
            {isBlackjackTab ? (
              <section className="space-y-6 animate-in fade-in duration-300">
                <div className="flex justify-between items-center mb-4">
                  <button onClick={() => window.location.href = window.location.origin} className="px-5 py-2.5 bg-gray-900 border border-gray-800 hover:border-nobet-green rounded-xl text-xs font-bold uppercase tracking-widest text-gray-400 hover:text-white transition-all shadow-md">← Volver Atrás</button>
                  <h2 className="text-xl font-black italic tracking-tighter uppercase text-white">Classic <span className="text-nobet-green">21 Terminal</span></h2>
                </div>
                <Blackjack balance={user?.balance || 0} onBalanceUpdate={() => { fetchProfile(); fetchLeaderboard(leaderboardType); }} autoOpen={true} />
              </section>

            ) : isDiceTab ? (
              <section className="space-y-6 animate-in fade-in duration-300">
                <div className="flex justify-between items-center mb-4">
                  <button onClick={() => window.location.href = window.location.origin} className="px-5 py-2.5 bg-gray-900 border border-gray-800 hover:border-nobet-green rounded-xl text-xs font-bold uppercase tracking-widest text-gray-400 hover:text-white transition-all shadow-md">← Volver Atrás</button>
                  <h2 className="text-xl font-black italic tracking-tighter uppercase text-white">Digital <span className="text-nobet-green">Dice</span></h2>
                </div>
                <Dice balance={user?.balance || 0} onBalanceUpdate={() => { fetchProfile(); fetchLeaderboard(leaderboardType); }} />
              </section>

            ) : (
              <>
                {/* RULETA */}
                <section>
                    <div className="flex items-center gap-4 mb-8">
                        <h2 className="text-2xl font-black italic tracking-tighter uppercase text-white">Live <span className="text-nobet-green">Roulette</span></h2>
                        <div className="h-px bg-gray-800 flex-1" />
                    </div>
                    <Roulette 
                      balance={user?.balance || 0} 
                      onBalanceUpdate={(newBalance) => {
                        if (typeof newBalance === 'number') {
                          setUser(u => u ? {...u, balance: newBalance} : null);
                        } else {
                          fetchProfile();
                        }
                      }} 
                    />
                </section>

                {/* CASINO LOBBY */}
                <section>
                    <div className="flex items-center gap-4 mb-8">
                        <h2 className="text-2xl font-black italic tracking-tighter uppercase text-white">Casino <span className="text-nobet-green">Lobby</span></h2>
                        <div className="h-px bg-gray-800 flex-1" />
                    </div>
                    
                    <div className="grid md:grid-cols-2 gap-8">
                      <div className="bg-nobet-card border border-gray-800 p-12 rounded-[3.5rem] shadow-2xl hover:border-nobet-green/40 transition-all group relative overflow-hidden">
                        <div className="relative z-10">
                          <h2 className="text-4xl font-black text-white mb-3 italic tracking-tighter uppercase">Blackjack</h2>
                          <p className="text-gray-500 text-[10px] mb-10 font-black uppercase tracking-[0.4em]">High Stakes Protocol</p>
                          <button onClick={() => window.open('?view=blackjack', '_blank')} className="w-full bg-nobet-green py-6 rounded-2xl text-nobet-dark font-black text-sm tracking-[0.2em] hover:bg-emerald-400 transition-all shadow-xl italic">Initialize Game</button>
                        </div>
                        <div className="absolute -right-6 -bottom-6 text-[12rem] font-black text-white/[0.02] italic select-none uppercase">21</div>
                      </div>

                      <div className="bg-nobet-card border border-gray-800 p-12 rounded-[3.5rem] shadow-2xl hover:border-nobet-green/40 transition-all group relative overflow-hidden">
                        <div className="relative z-10">
                          <h2 className="text-4xl font-black text-white mb-3 italic tracking-tighter uppercase">Dice</h2>
                          <p className="text-gray-500 text-[10px] mb-10 font-black uppercase tracking-[0.4em]">Algorithmic RNG</p>
                          <button onClick={() => window.open('?view=dice', '_blank')} className="w-full bg-nobet-green py-6 rounded-2xl text-nobet-dark font-black text-sm tracking-[0.2em] hover:bg-emerald-400 transition-all shadow-xl italic">Initialize Game</button>
                        </div>
                        <div className="absolute -right-10 -bottom-6 text-[12rem] font-black text-white/[0.02] italic select-none uppercase">100</div>
                      </div>
                    </div>
                </section>
              </>
            )}

          </div>

          <aside className="lg:col-span-1">
            <div className="bg-nobet-card border border-gray-800 rounded-[2.5rem] p-10 shadow-2xl sticky top-32">
              <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.3em] mb-4 border-b border-gray-800 pb-4">Top Performers</h3>
              
              {/* SELECTOR ENTRE GLOBAL Y AMIGOS */}
              <div className="flex gap-2 mb-6 bg-black/30 p-1 rounded-xl border border-gray-800/60">
                <button 
                  onClick={() => setLeaderboardType('global')} 
                  className={`flex-1 py-2 text-[9px] font-black uppercase tracking-wider rounded-lg transition-all ${leaderboardType === 'global' ? 'bg-nobet-green text-nobet-dark shadow' : 'text-gray-500 hover:text-white'}`}
                >
                  Global
                </button>
                <button 
                  onClick={() => setLeaderboardType('friends')} 
                  className={`flex-1 py-2 text-[9px] font-black uppercase tracking-wider rounded-lg transition-all ${leaderboardType === 'friends' ? 'bg-nobet-green text-nobet-dark shadow' : 'text-gray-500 hover:text-white'}`}
                >
                  Amigos
                </button>
              </div>

              <div className="space-y-4">
                {leaderboard.map((player, index) => (
                  <div
                    key={player.id || index}
                    className="flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-mono text-gray-700">
                        0{index + 1}
                      </span>

                      <span className="text-sm font-bold text-gray-400 group-hover:text-white transition-colors">
                        {player.username}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono font-black text-white italic">
                        {Number(player.balance).toLocaleString('es-ES')}
                      </span>

                      {leaderboardType === 'friends' && (
                        <button
                          onClick={() => handleRemoveFriend(player.id)}
                          className="text-red-500 text-[9px] font-black uppercase hover:text-red-400 transition-all"
                        >
                          X
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {leaderboard.length === 0 && (
                  <p className="text-[10px] text-gray-600 font-bold text-center uppercase tracking-wider py-4">No hay registros</p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default App;