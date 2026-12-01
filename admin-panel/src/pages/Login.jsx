import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/admin';
import { useAuth } from '../context/AuthContext';
import { AlertBanner } from '../components/ui';
import { Logo } from '../components/icons';

export default function Login() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const data = await authApi.login(username.trim(), password);
      if (data.role !== 'admin' && data.role !== 'superAdmin') {
        setErr('Only admin accounts can access this panel.');
        return;
      }
      login(data.token, data.role, username.trim());
      nav('/');
    } catch (e2) {
      setErr(e2?.response?.data?.error || 'Login failed. Check backend at ' + (import.meta.env.VITE_API_URL || 'http://localhost:3000'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-ink-900">
      <div className="relative hidden flex-1 flex-col justify-between overflow-hidden p-10 lg:flex">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand-600/30 blur-[120px]" />
          <div className="absolute -bottom-24 right-0 h-[28rem] w-[28rem] rounded-full bg-indigo-500/20 blur-[130px]" />
          <div className="absolute inset-0 opacity-[0.15]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        </div>
        <div className="relative flex items-center gap-3">
          <Logo />
          <div>
            <p className="text-[15px] font-bold text-white">Guard Monitor</p>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-400">Admin Console</p>
          </div>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white">Every guard.<br />Every geofence.<br /><span className="bg-gradient-to-r from-indigo-300 to-brand-200 bg-clip-text text-transparent">Live, in one view.</span></h1>
          <p className="mt-4 text-[15px] leading-relaxed text-slate-400">Attendance with photo proof, GPS batch tracking, instant outside-area alerts and full shift trails.</p>
          <div className="mt-8 grid grid-cols-3 gap-3">
            {[
              ['99.9%', 'Uptime'],
              ['~20s', 'GPS cadence'],
              ['6', 'Alert types'],
            ].map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-white/5 px-4 py-3 ring-1 ring-white/10 backdrop-blur">
                <p className="text-lg font-bold text-white">{v}</p>
                <p className="text-[11px] text-slate-400">{l}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-slate-500">Photo-verified check-in · Geofence enforcement · Realtime Socket.IO</p>
      </div>
      <div className="flex flex-1 items-center justify-center bg-[#f4f6fb] p-4 sm:p-8">
        <form onSubmit={submit} className="w-full max-w-[400px] rounded-3xl bg-white p-6 shadow-pop ring-1 ring-slate-200/70 sm:p-8">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <Logo size="h-11 w-11" />
            <div>
              <h1 className="text-base font-bold text-slate-900">Guard Monitor</h1>
              <p className="text-[11px] uppercase tracking-widest text-slate-400">Admin Console</p>
            </div>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Welcome back</h2>
          <p className="mt-1 text-[13px] text-slate-500">Sign in to manage guards, sites and shifts.</p>
          {err && (
            <div className="mt-4">
              <AlertBanner>{err}</AlertBanner>
            </div>
          )}
          <div className="mt-5 space-y-4">
            <label className="block">
              <span className="label">Username</span>
              <input
                className="input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                placeholder="admin"
              />
            </label>
            <label className="block">
              <span className="label">Password</span>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
              />
            </label>
            <button disabled={loading} className="btn-primary w-full !py-3">
              {loading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : null}
              {loading ? 'Signing in…' : 'Sign in to dashboard'}
            </button>
            <p className="text-center text-[11px] text-slate-400">
              API · {import.meta.env.VITE_API_URL || 'proxy /api'}
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}