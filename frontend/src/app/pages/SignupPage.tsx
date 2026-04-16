import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Droplet, Mail, Lock, User, Phone, MapPin, Calendar, UserCircle, Building2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { donors, hospitals } from '../../services/api';

type UserRole = 'donor' | 'hospital' | 'receiver';

export default function SignupPage() {
  const navigate = useNavigate();
  const { register, isLoading, error, clearError } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>('donor');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    // Donor specific
    age: '',
    bloodGroup: '',
    lastDonation: '',
    // Hospital specific
    hospitalName: '',
    licenseId: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    clearError();
    const displayName = selectedRole === 'hospital' ? formData.hospitalName : formData.name;

    try {
      const createdUser = await register({
        email: formData.email,
        password: formData.password,
        name: displayName,
        phone: formData.phone,
        address: formData.address,
        role: selectedRole,
      });

      if (selectedRole === 'donor') {
        await donors.createProfile({
          user_id: createdUser.id,
          blood_group: formData.bloodGroup,
          age: Number(formData.age),
          is_eligible: true,
          health_conditions: '',
          verified: false,
        });
      }

      if (selectedRole === 'hospital') {
        await hospitals.createProfile({
          user_id: createdUser.id,
          hospital_name: formData.hospitalName,
          license_id: formData.licenseId,
          bed_count: 0,
          verified: false,
          emergency_contact: formData.phone,
        });
      }

      navigate('/login');
    } catch {
      // Error is surfaced from AuthContext.
    }
  };

  return (
    <div className="app-shell text-white flex items-center justify-center p-4 py-12 relative overflow-hidden">
      <div className="absolute inset-0 app-grid-overlay opacity-35" />
      <div className="ambient-orb h-72 w-72 bg-red-500/30 -left-20 -top-16" />
      <div className="ambient-orb h-64 w-64 bg-orange-500/20 -right-12 top-24" />
      
      {/* Signup Card */}
      <div className="relative w-full max-w-2xl">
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
            <h1 className="text-3xl font-bold mb-2">Create Account</h1>
            <p className="text-gray-400">Join our blood donation community</p>
          </div>

          {/* Role Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-3">I am a</label>
            <div className="grid grid-cols-3 gap-4">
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
                <div className="font-medium">Blood Donor</div>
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
                <div className="font-medium">Blood Receiver</div>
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
                <div className="font-medium">Hospital/Bank</div>
              </button>
            </div>
          </div>

          {/* Signup Form */}
          <form onSubmit={handleSignup} className="space-y-4">
            {(selectedRole === 'donor' || selectedRole === 'receiver') ? (
              <>
                {/* Donor Form */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="Enter your name"
                        className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none transition-all duration-200"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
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
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="Create password"
                        className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none transition-all duration-200"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Phone Number</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="Enter phone number"
                        className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none transition-all duration-200"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Age</label>
                    <input
                      type="number"
                      name="age"
                      value={formData.age}
                      onChange={handleChange}
                      placeholder="Enter your age"
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none transition-all duration-200"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Blood Group</label>
                    <select
                      name="bloodGroup"
                      value={formData.bloodGroup}
                      onChange={handleChange}
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none transition-all duration-200"
                      required
                    >
                      <option value="">Select blood group</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Last Donation Date (Optional)</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="date"
                      name="lastDonation"
                      value={formData.lastDonation}
                      onChange={handleChange}
                      className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none transition-all duration-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Address</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      placeholder="Enter your address"
                      className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none transition-all duration-200"
                      required
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Hospital Form */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Hospital Name</label>
                    <div className="relative">
                      <Droplet className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        name="hospitalName"
                        value={formData.hospitalName}
                        onChange={handleChange}
                        placeholder="Enter hospital name"
                        className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none transition-all duration-200"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="Enter email"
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
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="Create password"
                        className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none transition-all duration-200"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Phone Number</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="Enter phone number"
                        className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none transition-all duration-200"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">License ID</label>
                    <input
                      type="text"
                      name="licenseId"
                      value={formData.licenseId}
                      onChange={handleChange}
                      placeholder="Enter license ID"
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none transition-all duration-200"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Address</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      placeholder="Enter hospital address"
                      className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none transition-all duration-200"
                      required
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl ui-btn-primary font-medium mt-6 disabled:opacity-60"
            >
              {isLoading ? 'Creating Account...' : 'Create Account'}
            </button>

            {error && (
              <p className="text-sm text-red-400 text-center">{error}</p>
            )}
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-400 text-sm">
              Already have an account?{' '}
              <button
                onClick={() => navigate('/login')}
                className="text-red-400 hover:text-red-300 font-medium transition-colors"
              >
                Sign in here
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}