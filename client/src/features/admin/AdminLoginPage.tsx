import { useEffect, useState, type FormEvent } from 'react';
import { Lock, LogIn } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { DbcLogoIcon } from '../../components/BrandMark';
import { adminApi } from './adminApi';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('prasannavijay32@gmail.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    adminApi
      .me()
      .then(() => {
        if (mounted) navigate('/admin', { replace: true });
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await adminApi.login(email.trim(), password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#080A0F] text-[#F8F7F4] flex items-center justify-center p-5">
      <div className="w-full max-w-md rounded-2xl bg-[#111520] border border-white/10 p-7 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-3">
          <DbcLogoIcon size={40} />
          <div>
            <p className="text-[11px] font-heading font-bold uppercase tracking-[0.2em] text-[#B9F36A]">
              Deep Breathe Cinema
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Wrapped &apos;26 Admin
            </h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="admin-email" className="block text-xs font-heading font-semibold text-white/75">
              Administrator Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0D14] border border-white/15 text-sm text-white outline-none focus:border-[#7C5CFF]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-password" className="block text-xs font-heading font-semibold text-white/75">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter administrator password"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0D14] border border-white/15 text-sm text-white outline-none focus:border-[#7C5CFF]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-[#FF5E8E]/15 border border-[#FF5E8E]/40 px-3.5 py-2.5 text-xs text-[#FF8FA8]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#7C5CFF] hover:bg-[#8E72FF] text-white font-heading font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer transition-colors"
          >
            {loading ? <Lock className="w-4 h-4 animate-pulse" /> : <LogIn className="w-4 h-4" />}
            <span>{loading ? 'Signing in...' : 'Sign In to Admin Console'}</span>
          </button>
        </form>

        <p className="text-[11px] text-white/45 text-center">
          Protected by HttpOnly server sessions &amp; rate limiting.
        </p>
      </div>
    </main>
  );
}
