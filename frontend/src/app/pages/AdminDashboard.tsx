import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { 
  Droplet, 
  Users, 
  Building2,
  Activity,
  TrendingUp,
  Bell,
  Search,
  Filter,
  Eye,
  CheckCircle,
  XCircle,
  AlertTriangle
} from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { admin, auth, requests as requestsApi, UserResponse } from '../../services/api';
import SettingsDropdown from '../components/dashboard/SettingsDropdown';

interface DonorData {
  id: string;
  name: string;
  email: string;
  bloodGroup: string;
  phone: string;
  totalDonations: number;
  lastDonation: string;
  status: 'active' | 'inactive';
}

interface HospitalData {
  id: string;
  name: string;
  email: string;
  phone: string;
  licenseId: string;
  totalRequests: number;
  pendingRequests: number;
  status: 'verified' | 'pending' | 'suspended';
}

interface InventoryData {
  id: string;
  hospitalName: string;
  city: string;
  state: string;
  country: string;
  bloodGroups: {
    'A+': number;
    'A-': number;
    'B+': number;
    'B-': number;
    'AB+': number;
    'AB-': number;
    'O+': number;
    'O-': number;
  };
  lastUpdated: string;
}

interface BloodRequestData {
  id: string;
  hospitalId: string;
  hospitalName: string;
  bloodGroup: string;
  unitsNeeded: number;
  status: 'pending' | 'accepted' | 'completed';
  createdAt: string;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [activeTab, setActiveTab] = useState<'donors' | 'hospitals'>('donors');
  const [inventoryFilters, setInventoryFilters] = useState({
    country: 'all',
    state: 'all',
    city: 'all'
  });
  
  const [donors, setDonors] = useState<DonorData[]>([
    {
      id: 'D001',
      name: 'John Doe',
      email: 'john.doe@email.com',
      bloodGroup: 'O+',
      phone: '+1 (555) 111-2222',
      totalDonations: 5,
      lastDonation: '2026-03-15',
      status: 'active'
    },
    {
      id: 'D002',
      name: 'Sarah Smith',
      email: 'sarah.smith@email.com',
      bloodGroup: 'A+',
      phone: '+1 (555) 333-4444',
      totalDonations: 3,
      lastDonation: '2026-02-20',
      status: 'active'
    },
    {
      id: 'D003',
      name: 'Mike Johnson',
      email: 'mike.j@email.com',
      bloodGroup: 'B-',
      phone: '+1 (555) 555-6666',
      totalDonations: 8,
      lastDonation: '2026-04-01',
      status: 'active'
    },
    {
      id: 'D004',
      name: 'Emily Davis',
      email: 'emily.d@email.com',
      bloodGroup: 'AB+',
      phone: '+1 (555) 777-8888',
      totalDonations: 2,
      lastDonation: '2025-12-10',
      status: 'inactive'
    }
  ]);

  const [hospitals, setHospitals] = useState<HospitalData[]>([
    {
      id: 'H001',
      name: 'CityCare Hospital',
      email: 'contact@citycare.com',
      phone: '+1 (555) 123-4567',
      licenseId: 'LIC-2024-CC-789',
      totalRequests: 45,
      pendingRequests: 3,
      status: 'verified'
    },
    {
      id: 'H002',
      name: 'Central Medical Center',
      email: 'info@centralmed.com',
      phone: '+1 (555) 234-5678',
      licenseId: 'LIC-2024-CM-456',
      totalRequests: 32,
      pendingRequests: 5,
      status: 'verified'
    },
    {
      id: 'H003',
      name: 'Community Health Clinic',
      email: 'contact@commhealth.com',
      phone: '+1 (555) 345-6789',
      licenseId: 'LIC-2024-CH-123',
      totalRequests: 12,
      pendingRequests: 1,
      status: 'pending'
    }
  ]);

  const [inventoryData, setInventoryData] = useState<InventoryData[]>([
    {
      id: 'INV-001',
      hospitalName: 'CityCare Hospital',
      city: 'New York',
      state: 'New York',
      country: 'USA',
      bloodGroups: { 'A+': 245, 'A-': 87, 'B+': 156, 'B-': 45, 'AB+': 23, 'AB-': 67, 'O+': 312, 'O-': 12 },
      lastUpdated: '2026-04-09 10:30 AM'
    },
    {
      id: 'INV-002',
      hospitalName: 'Central Medical Center',
      city: 'Los Angeles',
      state: 'California',
      country: 'USA',
      bloodGroups: { 'A+': 189, 'A-': 65, 'B+': 134, 'B-': 38, 'AB+': 45, 'AB-': 52, 'O+': 278, 'O-': 23 },
      lastUpdated: '2026-04-09 09:15 AM'
    },
    {
      id: 'INV-003',
      hospitalName: 'Metropolitan Health',
      city: 'Chicago',
      state: 'Illinois',
      country: 'USA',
      bloodGroups: { 'A+': 167, 'A-': 43, 'B+': 98, 'B-': 29, 'AB+': 18, 'AB-': 34, 'O+': 201, 'O-': 15 },
      lastUpdated: '2026-04-09 08:45 AM'
    },
    {
      id: 'INV-004',
      hospitalName: 'Royal Hospital',
      city: 'London',
      state: 'England',
      country: 'UK',
      bloodGroups: { 'A+': 234, 'A-': 78, 'B+': 145, 'B-': 56, 'AB+': 67, 'AB-': 45, 'O+': 289, 'O-': 34 },
      lastUpdated: '2026-04-09 02:20 PM'
    },
    {
      id: 'INV-005',
      hospitalName: 'Apollo Hospital',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      bloodGroups: { 'A+': 312, 'A-': 94, 'B+': 267, 'B-': 78, 'AB+': 89, 'AB-': 56, 'O+': 401, 'O-': 45 },
      lastUpdated: '2026-04-09 03:45 PM'
    }
  ]);

  const countries = ['all', ...Array.from(new Set(inventoryData.map(i => i.country)))];
  const states = inventoryFilters.country === 'all' 
    ? ['all'] 
    : ['all', ...Array.from(new Set(inventoryData.filter(i => i.country === inventoryFilters.country).map(i => i.state)))];
  const cities = inventoryFilters.state === 'all' 
    ? ['all'] 
    : ['all', ...Array.from(new Set(inventoryData.filter(i => i.state === inventoryFilters.state).map(i => i.city)))];

  const filteredInventory = inventoryData.filter(inv => {
    if (inventoryFilters.country !== 'all' && inv.country !== inventoryFilters.country) return false;
    if (inventoryFilters.state !== 'all' && inv.state !== inventoryFilters.state) return false;
    if (inventoryFilters.city !== 'all' && inv.city !== inventoryFilters.city) return false;
    return true;
  });

  const [statsData, setStatsData] = useState({
    totalDonors: donors.length,
    activeDonors: donors.filter(d => d.status === 'active').length,
    totalHospitals: hospitals.length,
    verifiedHospitals: hospitals.filter(h => h.status === 'verified').length,
    totalDonations: donors.reduce((sum, d) => sum + d.totalDonations, 0),
    pendingRequests: hospitals.reduce((sum, h) => sum + h.pendingRequests, 0)
  });

  const [activityData, setActivityData] = useState([
    { month: 'Jan', donations: 45, requests: 52 },
    { month: 'Feb', donations: 38, requests: 45 },
    { month: 'Mar', donations: 52, requests: 58 },
    { month: 'Apr', donations: 29, requests: 34 }
  ]);

  const [bloodGroupData, setBloodGroupData] = useState([
    { group: 'A+', count: 145 },
    { group: 'A-', count: 67 },
    { group: 'B+', count: 123 },
    { group: 'B-', count: 45 },
    { group: 'AB+', count: 34 },
    { group: 'AB-', count: 23 },
    { group: 'O+', count: 189 },
    { group: 'O-', count: 56 }
  ]);

  const [eventRegistrations, setEventRegistrations] = useState<Array<{
    id: string;
    eventId: string;
    eventTitle: string;
    hospitalId: string;
    hospitalName: string;
    userId: string;
    userName: string;
    userEmail: string;
    userPhone: string;
    userAddress: string;
    userRole: string;
    bloodGroup: string | null;
    donated: boolean;
    donatedUnits: number;
    donationMarkedAt: string | null;
    createdAt: string;
  }>>([]);
  const [bloodRequests, setBloodRequests] = useState<BloodRequestData[]>([]);

  const loadAdminData = useCallback(async (showLoader = true) => {
    const currentUser = auth.getUser();
    if (!currentUser) {
      navigate('/login');
      return;
    }

    setUser(currentUser);
    try {
      if (showLoader) {
        setIsLoadingData(true);
      }
      const [overview, liveRequests] = await Promise.all([
        admin.getOverview(),
        requestsApi.getAll(),
      ]);

      setDonors(overview.donors as DonorData[]);
      setHospitals(overview.hospitals as HospitalData[]);
      setInventoryData(overview.inventory as InventoryData[]);
      setStatsData(overview.stats);
      setActivityData(overview.activity);
      setBloodGroupData(overview.bloodGroups);
      setEventRegistrations(overview.eventRegistrations || []);
      setBloodRequests(
        (liveRequests || []).map((requestItem: any) => ({
          id: requestItem.id,
          hospitalId: requestItem.hospital_id,
          hospitalName:
            (overview.bloodRequests || []).find((item) => item.id === requestItem.id)?.hospitalName ||
            'Unknown Hospital',
          bloodGroup: requestItem.blood_group,
          unitsNeeded: requestItem.units_needed,
          status: requestItem.status,
          createdAt: requestItem.created_at,
        })) as BloodRequestData[]
      );
    } catch (error) {
      console.error('Failed to load admin dashboard data:', error);
    } finally {
      if (showLoader) {
        setIsLoadingData(false);
      }
    }
  }, [navigate]);

  useEffect(() => {
    loadAdminData(true);

    const intervalId = window.setInterval(() => {
      loadAdminData(false);
    }, 10000);

    return () => window.clearInterval(intervalId);
  }, [loadAdminData]);

  const handleLogout = () => {
    auth.logout().finally(() => navigate('/login'));
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
      case 'verified':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'inactive':
      case 'suspended':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  return (
    <div className="app-shell relative overflow-hidden bg-slate-50 text-slate-800 dark:bg-[#0B1220] dark:text-gray-200">
      <div className="absolute inset-0 app-grid-overlay opacity-30" />
      <div className="ambient-orb h-72 w-72 bg-red-500/10 -left-24 -top-16 dark:bg-red-500/20" />
      <div className="ambient-orb h-64 w-64 bg-orange-500/8 -right-16 top-32 dark:bg-orange-500/15" />
      
      {/* Navigation Bar */}
      <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-xl dark:border-gray-800 dark:bg-black/30">
        <div className="mx-auto max-w-7xl px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-3 cursor-pointer text-left transition-opacity hover:opacity-90"
              aria-label="Go to landing page"
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center shadow-lg shadow-red-500/30">
                <Droplet className="w-6 h-6 fill-white" />
              </div>
              <span className="font-bold text-xl bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                RedDrop Admin
              </span>
            </button>

            {/* Navigation Links */}
            <div className="hidden md:flex items-center gap-2 lg:gap-3">
              <button className="inline-flex h-10 items-center justify-center rounded-lg bg-slate-100 px-4 text-sm font-medium text-slate-900 transition-all duration-200 dark:bg-gray-800 dark:text-white">
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin/reports')}
                className="inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-slate-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
              >
                Reports
              </button>
              <button className="inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-slate-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white">
                Settings
              </button>
            </div>

            {/* Right Section */}
            <div className="flex items-center gap-3">
              <button className="relative h-10 w-10 flex items-center justify-center rounded-lg bg-gray-100 text-slate-500 transition-all duration-200 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              </button>

              <div className="flex h-10 items-center gap-2 rounded-lg bg-gray-100 px-3 dark:bg-gray-800">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-500 text-white text-sm font-semibold">
                  A
                </div>
                <span className="text-sm font-medium text-gray-800 dark:text-gray-100">Admin</span>
              </div>

              <SettingsDropdown onProfileClick={scrollToTop} onLogout={handleLogout} profileLabel="Admin Settings" />
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-7xl px-6 py-6 space-y-6">
        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-8">
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-transparent pointer-events-none" />
          <div className="relative">
            <h1 className="text-4xl font-bold mb-2">Admin Dashboard</h1>
            <p className="text-gray-400 text-lg">Monitor and manage the entire blood bank system</p>
            {isLoadingData && <p className="text-sm text-gray-500 mt-2">Loading live data...</p>}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-6 hover:border-white/20 transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-400" />
              </div>
              <span className="text-xs text-gray-400">Total</span>
            </div>
            <p className="text-3xl font-bold mb-1">{statsData.totalDonors}</p>
            <p className="text-sm text-gray-400">Registered Donors</p>
            <div className="mt-2 text-xs text-green-400">
              {statsData.activeDonors} active
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-6 hover:border-white/20 transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center">
                <Building2 className="w-6 h-6 text-green-400" />
              </div>
              <span className="text-xs text-gray-400">Total</span>
            </div>
            <p className="text-3xl font-bold mb-1">{statsData.totalHospitals}</p>
            <p className="text-sm text-gray-400">Partner Hospitals</p>
            <div className="mt-2 text-xs text-green-400">
              {statsData.verifiedHospitals} verified
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-6 hover:border-white/20 transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center">
                <Droplet className="w-6 h-6 text-red-400" />
              </div>
              <span className="text-xs text-gray-400">Total</span>
            </div>
            <p className="text-3xl font-bold mb-1">{statsData.totalDonations}</p>
            <p className="text-sm text-gray-400">Blood Donations</p>
            <div className="mt-2 text-xs text-blue-400">
              This month: 29
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-6 hover:border-white/20 transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-yellow-500/20 flex items-center justify-center">
                <Activity className="w-6 h-6 text-yellow-400" />
              </div>
              <span className="text-xs text-gray-400">Active</span>
            </div>
            <p className="text-3xl font-bold mb-1">{statsData.pendingRequests}</p>
            <p className="text-sm text-gray-400">Pending Requests</p>
            <div className="mt-2 text-xs text-yellow-400">
              Requires attention
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-6">
            <div className="flex items-center gap-2 mb-6">
              <TrendingUp className="w-5 h-5 text-red-400" />
              <h3 className="text-lg font-bold">System Activity</h3>
            </div>
            
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={activityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                <XAxis dataKey="month" stroke="#666" tick={{ fill: '#666', fontSize: 12 }} />
                <YAxis stroke="#666" tick={{ fill: '#666', fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1a1a1a', 
                    border: '1px solid #333',
                    borderRadius: '12px',
                    padding: '8px 12px'
                  }}
                  labelStyle={{ color: '#fff' }}
                />
                <Line 
                  key="donations-line"
                  type="monotone" 
                  dataKey="donations" 
                  stroke="#ff4d4d" 
                  strokeWidth={3}
                  dot={{ fill: '#ff4d4d', r: 4 }}
                />
                <Line 
                  key="requests-line"
                  type="monotone" 
                  dataKey="requests" 
                  stroke="#666" 
                  strokeWidth={3}
                  dot={{ fill: '#666', r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-6">
            <div className="flex items-center gap-2 mb-6">
              <Droplet className="w-5 h-5 text-red-400" />
              <h3 className="text-lg font-bold">Blood Group Distribution</h3>
            </div>
            
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={bloodGroupData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                <XAxis dataKey="group" stroke="#666" tick={{ fill: '#666', fontSize: 12 }} />
                <YAxis stroke="#666" tick={{ fill: '#666', fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1a1a1a', 
                    border: '1px solid #333',
                    borderRadius: '12px',
                    padding: '8px 12px'
                  }}
                  labelStyle={{ color: '#fff' }}
                />
                <Bar key="blood-group-bar" dataKey="count" fill="#ff4d4d" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold mb-1">Event Registrations</h2>
              <p className="text-gray-400">All donor registrations across hospital events</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-red-500/20 text-red-400 text-xs font-medium">
              {eventRegistrations.length}
            </span>
          </div>

          {eventRegistrations.length === 0 ? (
            <div className="text-center py-10 text-gray-400">No event registrations found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-400 border-b border-white/10">
                    <th className="py-3 pr-4 font-medium">Event</th>
                    <th className="py-3 pr-4 font-medium">Hospital</th>
                    <th className="py-3 pr-4 font-medium">User</th>
                    <th className="py-3 pr-4 font-medium">Blood Group</th>
                    <th className="py-3 pr-4 font-medium">Donation</th>
                    <th className="py-3 pr-4 font-medium">Phone</th>
                    <th className="py-3 pr-4 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {eventRegistrations.map((registration) => (
                    <tr key={registration.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="py-3 pr-4 text-white">{registration.eventTitle}</td>
                      <td className="py-3 pr-4 text-gray-300">{registration.hospitalName}</td>
                      <td className="py-3 pr-4 text-gray-300">
                        <div>{registration.userName}</div>
                        <div className="text-xs text-gray-500">{registration.userEmail}</div>
                      </td>
                      <td className="py-3 pr-4 text-gray-300">{registration.bloodGroup || 'N/A'}</td>
                      <td className="py-3 pr-4 text-gray-300">
                        {registration.donated ? `Donated (${registration.donatedUnits} unit)` : 'Pending'}
                      </td>
                      <td className="py-3 pr-4 text-gray-300">{registration.userPhone}</td>
                      <td className="py-3 pr-4 text-gray-300">{new Date(registration.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold mb-1">Blood Requests</h2>
              <p className="text-gray-400">Live request status across hospitals</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-400 text-xs font-medium">
              {bloodRequests.length}
            </span>
          </div>

          {bloodRequests.length === 0 ? (
            <div className="text-center py-10 text-gray-400">No blood requests found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-400 border-b border-white/10">
                    <th className="py-3 pr-4 font-medium">Hospital</th>
                    <th className="py-3 pr-4 font-medium">Blood Group</th>
                    <th className="py-3 pr-4 font-medium">Units</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 pr-4 font-medium">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {bloodRequests.map((requestItem) => (
                    <tr key={requestItem.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="py-3 pr-4 text-gray-300">{requestItem.hospitalName}</td>
                      <td className="py-3 pr-4 text-gray-300">{requestItem.bloodGroup}</td>
                      <td className="py-3 pr-4 text-gray-300">{requestItem.unitsNeeded}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={
                            requestItem.status === 'completed'
                              ? 'text-green-500'
                              : requestItem.status === 'accepted'
                                ? 'text-blue-400'
                                : 'text-yellow-500'
                          }
                        >
                          {requestItem.status}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-gray-300">{new Date(requestItem.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Global Inventory Section */}
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold mb-1">Global Blood Inventory</h2>
              <p className="text-gray-400">Monitor blood stock levels across all locations</p>
            </div>
            
            <div className="flex items-center gap-3">
              <select
                value={inventoryFilters.country}
                onChange={(e) => setInventoryFilters({ country: e.target.value, state: 'all', city: 'all' })}
                className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none text-sm transition-all duration-200"
              >
                {countries.map(country => (
                  <option key={country} value={country}>
                    {country === 'all' ? 'All Countries' : country}
                  </option>
                ))}
              </select>

              <select
                value={inventoryFilters.state}
                onChange={(e) => setInventoryFilters({ ...inventoryFilters, state: e.target.value, city: 'all' })}
                className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none text-sm transition-all duration-200"
                disabled={inventoryFilters.country === 'all'}
              >
                {states.map(state => (
                  <option key={state} value={state}>
                    {state === 'all' ? 'All States' : state}
                  </option>
                ))}
              </select>

              <select
                value={inventoryFilters.city}
                onChange={(e) => setInventoryFilters({ ...inventoryFilters, city: e.target.value })}
                className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none text-sm transition-all duration-200"
                disabled={inventoryFilters.state === 'all'}
              >
                {cities.map(city => (
                  <option key={city} value={city}>
                    {city === 'all' ? 'All Cities' : city}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-4">
            {filteredInventory.map((inventory) => (
              <div
                key={inventory.id}
                className="rounded-2xl border border-white/10 bg-gradient-to-br from-gray-900/30 to-black/30 p-5 hover:border-white/20 transition-all duration-300"
              >
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-bold text-lg">{inventory.hospitalName}</h3>
                    <p className="text-sm text-gray-400">
                      {inventory.city}, {inventory.state}, {inventory.country}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400">Last Updated</p>
                    <p className="text-sm font-medium">{inventory.lastUpdated}</p>
                  </div>
                </div>

                <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
                  {Object.entries(inventory.bloodGroups).map(([group, units]) => {
                    const status = units > 200 ? 'sufficient' : units > 50 ? 'low' : 'critical';
                    const colorClass = 
                      status === 'sufficient' ? 'from-green-500/20 to-green-600/20 border-green-500/30' :
                      status === 'low' ? 'from-yellow-500/20 to-yellow-600/20 border-yellow-500/30' :
                      'from-red-500/20 to-red-600/20 border-red-500/30';
                    
                    return (
                      <div
                        key={group}
                        className={`rounded-xl border bg-gradient-to-br backdrop-blur-xl p-3 ${colorClass}`}
                      >
                        <div className="text-center">
                          <p className="text-lg font-bold mb-1">{group}</p>
                          <p className="text-sm font-medium">{units}</p>
                          <p className="text-xs text-gray-400">units</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {filteredInventory.length === 0 && (
              <div className="text-center py-12">
                <Droplet className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400">No inventory data found for selected filters</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}