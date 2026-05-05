import React, { useState } from 'react';
import { useStore } from '../store';
import { Lock, Mail } from 'lucide-react';

export const Login: React.FC = () => {
  const { users, setCurrentUser } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const user = users.find(u => u.email === email && u.password === password);
    if (user) {
      setCurrentUser(user);
    } else {
      setError('Invalid email or password');
    }
  };

  const handleQuickLogin = (user: any) => {
    setEmail(user.email || '');
    setPassword(user.password || '');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="bg-white text-slate-900 p-8 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="font-semibold text-2xl tracking-tight text-slate-900">Welcome to Ticketing</h1>
          <p className="text-sm text-slate-600 mt-2">Sign in to your account</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5 mb-8">
          {error && (
            <div className="bg-rose-50 text-rose-600 p-3 rounded-lg text-sm font-medium border border-rose-200">
              {error}
            </div>
          )}
          
          <div>
            <label htmlFor="email" className="block text-sm font-bold text-slate-800 mb-2">Email</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail size={16} className="text-slate-400" aria-hidden="true" />
              </div>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full border border-slate-300 rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm transition-all text-slate-900"
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-bold text-slate-800 mb-2">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock size={16} className="text-slate-400" aria-hidden="true" />
              </div>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full border border-slate-300 rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm transition-all text-slate-900"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-blue-700 text-white font-medium py-2.5 rounded-lg hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:ring-offset-2 transition-colors shadow-sm"
          >
            Sign In
          </button>
        </form>

        <div className="border-t border-slate-200 pt-6">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 text-center">Demo Accounts (Click to fill)</p>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-2" role="list" aria-label="Demo accounts">
            {users.map(user => (
              <button
                key={user.id}
                type="button"
                onClick={() => handleQuickLogin(user)}
                aria-label={`Fill credentials for ${user.name}, role: ${user.role}`}
                className="w-full text-left px-3 py-2 border border-slate-200 rounded-lg hover:border-blue-600 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all flex justify-between items-center group bg-slate-50"
              >
                <div className="flex flex-col">
                  <span className="font-medium text-sm text-slate-800 group-hover:text-blue-700">{user.name}</span>
                  <span className="text-xs text-slate-500">{user.email}</span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 group-hover:text-blue-700 bg-white border border-slate-200 px-2 py-1 rounded-md">{user.role}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
