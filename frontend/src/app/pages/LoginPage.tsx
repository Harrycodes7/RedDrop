import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Droplet, Mail, Lock, UserCircle, Building2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

type UserRole = 'admin' | 'donor' | 'hospital' | 'receiver';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading, error, clearError } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>('donor');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    clearError();
    try {
      await login(email, password);

      // Backend role determines navigation.
      const storedUser = localStorage.getItem('user');
      const role = storedUser ? JSON.parse(storedUser).role : selectedRole;

      switch (role) {
        case 'admin':
          navigate('/admin');
          break;
        case 'hospital':
          navigate('/hospital');
          break;
        case 'receiver':
          navigate('/receiver');
          break;
        case 'donor':
          navigate('/donor');
          break;
        default:
          navigate('/donor');
          break;
      }
    } catch {
      // Error is surfaced from AuthContext.
    }
  };

  return (
    <div className="app-shell text-white flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 app-grid-overlay opacity-35" />
      <div className="ambient-orb h-72 w-72 bg-red-500/30 -left-20 -top-16" />
      <div className="ambient-orb h-64 w-64 bg-orange-500/20 -right-12 top-24" />
      
      {/* Login Card */}
      <div className="relative w-full max-w-md">
        {/* Logo */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center justify-center gap-3 mb-8 cursor-pointer transition-opacity hover:opacity-90 mx-auto"
          aria-label="Go to landing page"
        >
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center shadow-lg shadow-red-500/30">
            <Droplet className="w-7 h-7 fill-white" />
          </div>
          <span className="font-bold text-3xl bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            RedDrop
          </span>
        </button>

        <div className="glass-panel rounded-3xl p-8 animate-fade-up-soft">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">Welcome Back</h1>
            <p className="text-gray-400">Sign in to your account</p>
          </div>

          {/* Role Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-3">Select Your Role</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedRole('donor')}
                className={`p-4 rounded-xl border transition-all duration-200 ${
                  selectedRole === 'donor'
                    ? 'bg-red-500/20 border-red-500/50 text-red-400'
                    : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                }`}
              >
                <UserCircle className="w-6 h-6 mx-auto mb-2" />
                <div className="text-xs font-medium">Donor</div>
              </button>
              
              <button
                type="button"
                onClick={() => setSelectedRole('receiver')}
                className={`p-4 rounded-xl border transition-all duration-200 ${
                  selectedRole === 'receiver'
                    ? 'bg-red-500/20 border-red-500/50 text-red-400'
                    : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                }`}
              >
                <Droplet className="w-6 h-6 mx-auto mb-2" />
                <div className="text-xs font-medium">Receiver</div>
              </button>
              
              <button
                type="button"
                onClick={() => setSelectedRole('hospital')}
                className={`p-4 rounded-xl border transition-all duration-200 ${
                  selectedRole === 'hospital'
                    ? 'bg-red-500/20 border-red-500/50 text-red-400'
                    : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                }`}
              >
                <Building2 className="w-6 h-6 mx-auto mb-2" />
                <div className="text-xs font-medium">Hospital</div>
              </button>
              
              <button
                type="button"
                onClick={() => setSelectedRole('admin')}
                className={`p-4 rounded-xl border transition-all duration-200 ${
                  selectedRole === 'admin'
                    ? 'bg-red-500/20 border-red-500/50 text-red-400'
                    : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                }`}
              >
                <Lock className="w-6 h-6 mx-auto mb-2" />
                <div className="text-xs font-medium">Admin</div>
              </button>
            </div>
          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none transition-all duration-200"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none transition-all duration-200"
                  required
                />
              </div>
              <div className="mt-2 text-right">
                <button
                  type="button"
                  onClick={() => navigate('/forgot-password')}
                  className="text-sm text-red-400 hover:text-red-300 transition-colors"
                >
                  Forgot password?
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl ui-btn-primary font-medium disabled:opacity-60"
            >
              {isLoading ? 'Signing In...' : 'Sign In'}
            </button>

            {error && (
              <p className="text-sm text-red-400 text-center">{error}</p>
            )}
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-400 text-sm">
              Don't have an account?{' '}
              <button
                onClick={() => navigate('/signup')}
                className="text-red-400 hover:text-red-300 font-medium transition-colors"
              >
                Sign up here
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}