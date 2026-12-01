import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-sky-950 animate-gradient-x flex items-center justify-center p-4">
      {/* Animated floating gradient glows */}
      <div className="pointer-events-none absolute -top-28 -left-28 w-96 h-96 rounded-full bg-brand-500/25 blur-3xl animate-float-slow" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 w-[28rem] h-[28rem] rounded-full bg-indigo-500/25 blur-3xl animate-float-slow" style={{ animationDelay: '2.5s' }} />

      <div className="relative max-w-md w-full bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/25 p-8 animate-fade-up">
        <div className="text-center mb-7">
          <div className="w-14 h-14 bg-gradient-to-br from-brand-500 via-indigo-500 to-purple-600 animate-gradient-x rounded-2xl flex items-center justify-center text-white font-extrabold text-2xl mx-auto shadow-lg shadow-brand-600/35 mb-4 transition-transform duration-300 hover:scale-110 hover:rotate-3">
            W
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-brand-50 text-brand-700 border border-brand-200/70 mb-2">
            <Sparkles className="w-3 h-3 text-indigo-600" />
            AI Collaborative Workspace
          </span>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Sign in to your workspace</h2>
          <p className="text-sm text-slate-500 mt-1">Real-time collaboration &amp; predictive ML insights</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@workspace.local"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent text-sm transition"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 pr-11 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent text-sm transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 transition"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white font-semibold py-2.5 rounded-xl transition shadow-lg shadow-brand-600/25 disabled:opacity-50 mt-2"
          >
            <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        {/* Quick 1-Click Demo Login for Evaluators */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <p className="text-[11px] font-bold uppercase text-slate-500 mb-2.5 text-center tracking-wider">
            Quick Demo Login (1-Click Fill)
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => { setEmail('admin@workspace.local'); setPassword('password123'); }}
              className="px-2 py-2 bg-indigo-50/80 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-xl text-center transition border border-indigo-200/70"
            >
              👑 Admin
            </button>
            <button
              type="button"
              onClick={() => { setEmail('priya@workspace.local'); setPassword('password123'); }}
              className="px-2 py-2 bg-amber-50/80 hover:bg-amber-100 text-amber-700 text-xs font-semibold rounded-xl text-center transition border border-amber-200/70"
            >
              💼 Manager
            </button>
            <button
              type="button"
              onClick={() => { setEmail('rahul@workspace.local'); setPassword('password123'); }}
              className="px-2 py-2 bg-sky-50/80 hover:bg-sky-100 text-sky-700 text-xs font-semibold rounded-xl text-center transition border border-sky-200/70"
            >
              💻 Member
            </button>
          </div>
        </div>

        <div className="mt-5 text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="text-brand-600 font-semibold hover:text-indigo-600 hover:underline">
            Register here
          </Link>
        </div>
      </div>
    </div>
  );
}
