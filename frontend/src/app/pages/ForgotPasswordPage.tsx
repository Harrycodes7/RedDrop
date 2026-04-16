import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Droplet, Mail, Lock } from 'lucide-react';
import { auth } from '../../services/api';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await auth.forgotPassword({
        email,
        new_password: newPassword,
      });
      setMessage(response.message);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to reset password';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="app-shell text-white flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 app-grid-overlay opacity-35" />
      <div className="ambient-orb h-72 w-72 bg-red-500/30 -left-20 -top-16" />
      <div className="ambient-orb h-64 w-64 bg-orange-500/20 -right-12 top-24" />

      <div className="relative w-full max-w-md">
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
            <h1 className="text-3xl font-bold mb-2">Reset Password</h1>
            <p className="text-gray-400">Enter your account email and new password</p>
          </div>

          <form onSubmit={handleReset} className="space-y-4">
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
              <label className="block text-sm font-medium mb-2">New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none transition-all duration-200"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none transition-all duration-200"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl ui-btn-primary font-medium disabled:opacity-60"
            >
              {isSubmitting ? 'Resetting...' : 'Reset Password'}
            </button>

            {error && <p className="text-sm text-red-400 text-center">{error}</p>}
            {message && <p className="text-sm text-green-400 text-center">{message}</p>}
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => navigate('/login')}
              className="text-red-400 hover:text-red-300 font-medium transition-colors text-sm"
            >
              Back to login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
