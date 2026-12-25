import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, AlertCircle, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';

const AdminLogin = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) throw authError;

      if (authData.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role, is_active, is_banned')
          .eq('id', authData.user.id)
          .maybeSingle();

        if (!profile || profile.role !== 'admin' || !profile.is_active || profile.is_banned) {
          await supabase.auth.signOut();
          throw new Error('Accès réservé aux administrateurs MIDEESSI.');
        }

        navigate('/admin/dashboard');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Impossible de vous connecter. Vérifiez vos identifiants.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111111] flex flex-col justify-center px-5 py-12">
      <div className="w-full max-w-[420px] mx-auto space-y-6">
        <div className="text-center space-y-4">
          <Link to="/" className="inline-flex items-center justify-center" aria-label="MIDEESSI — Accueil">
            <img
              src="/mideessi-light.webp"
              alt="MIDEESSI"
              className="h-9 w-auto object-contain"
            />
          </Link>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#111111]">
              Administration
            </h1>
            <p className="text-sm text-[#4B5563]">
              Connectez-vous pour accéder au tableau de bord MIDEESSI.
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
          {error && (
            <div className="mb-5 p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-xl flex items-start gap-2.5 text-sm text-[#B91C1C]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-sm font-medium text-[#111111]">
                Adresse email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" />
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="w-full pl-10 pr-4 py-3 bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl text-sm text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:bg-white focus:border-[#191970] transition-colors"
                  placeholder="nom@mideessi.com"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-sm font-medium text-[#111111]">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" />
                <input
                  id="admin-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full pl-10 pr-4 py-3 bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl text-sm text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:bg-white focus:border-[#191970] transition-colors"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 rounded-full bg-[#191970] hover:bg-[#141560] disabled:opacity-60 text-white text-sm font-medium transition-colors"
            >
              {loading ? 'Connexion en cours…' : 'Se connecter'}
            </button>
          </form>
        </div>

        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5563] hover:text-[#191970] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour au site MIDEESSI</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
