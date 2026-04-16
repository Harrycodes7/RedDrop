import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { 
  Droplet, 
  User,
  Calendar,
  Heart,
  CheckCircle,
  MapPinned,
  ChevronDown
} from 'lucide-react';
import SettingsDropdown from '../components/dashboard/SettingsDropdown';
import { auth, donors, events as eventsService, inventory, requests, ReceiverRequestTimelineItem, UserResponse } from '../../services/api';

interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
  expectedDonors: number;
  registeredDonors: number;
  isRegistered?: boolean;
}

interface NearbySource {
  id: string;
  type: 'Blood Bank' | 'Donor';
  name: string;
  distanceKm: number;
  unitsAvailable: number;
  available: boolean;
  phone?: string;
  address?: string;
}

const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

export default function DonorDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [donorProfile, setDonorProfile] = useState<any>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [donationHistory, setDonationHistory] = useState<any[]>([]);
  const [eventRegistrationError, setEventRegistrationError] = useState<string | null>(null);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestSuccess, setRequestSuccess] = useState<string | null>(null);
  const [requestForm, setRequestForm] = useState({
    bloodGroup: '',
    unitsRequired: '',
    hospitalName: '',
    urgency: 'normal' as 'critical' | 'normal',
  });
  const [nearbyBloodGroup, setNearbyBloodGroup] = useState('A+');
  const [nearbySources, setNearbySources] = useState<NearbySource[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState<string | null>(null);
  const [receiverRequests, setReceiverRequests] = useState<ReceiverRequestTimelineItem[]>([]);
  const [receiverRequestsLoading, setReceiverRequestsLoading] = useState(false);
  const [receiverRequestsError, setReceiverRequestsError] = useState<string | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isBloodGroupDropdownOpen, setIsBloodGroupDropdownOpen] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const bloodGroupDropdownRef = useRef<HTMLDivElement | null>(null);
  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    bloodGroup: '',
  });

  const buildProfileForm = (sourceUser: UserResponse, sourceDonorProfile: any) => ({
    name: sourceUser.name || '',
    email: sourceUser.email || '',
    phone: sourceUser.phone || '',
    address: sourceUser.address || '',
    bloodGroup: sourceDonorProfile?.blood_group || '',
  });

  useEffect(() => {
    if (!isBloodGroupDropdownOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (bloodGroupDropdownRef.current && !bloodGroupDropdownRef.current.contains(event.target as Node)) {
        setIsBloodGroupDropdownOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsBloodGroupDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isBloodGroupDropdownOpen]);

  useEffect(() => {
    const loadDonorData = async () => {
      const currentUser = auth.getUser();
      if (!currentUser) {
        navigate('/login');
        return;
      }

      setUser(currentUser);
      const isReceiver = currentUser.role === 'receiver';

      try {
        const [activeEvents, myRegistrations] = await Promise.all([
          eventsService.getActive(),
          eventsService.getMyRegistrations().catch(() => []),
        ]);
        const registeredEventIds = new Set(myRegistrations.map((registration) => registration.event_id));
        setEvents(
          activeEvents.map((event: any) => {
            const eventDate = new Date(event.event_date);
            return {
              id: event.id,
              title: event.title,
              date: eventDate.toLocaleDateString(),
              time: eventDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              location: event.location,
              description: event.description,
              expectedDonors: event.expected_donors,
              registeredDonors: event.registered_donors,
              isRegistered: registeredEventIds.has(event.id),
            };
          })
        );

        if (!isReceiver) {
          const profile = await donors.getProfile(currentUser.id);
          setDonorProfile(profile);

          const donations = await donors.getDonationHistory(profile.id);
          setDonationHistory(
            donations.map((donation: any) => ({
              id: donation.id,
              date: new Date(donation.donation_date).toLocaleDateString(),
              location: `Hospital ID: ${donation.hospital_id}`,
              units: donation.units_donated,
              status: donation.status,
            }))
          );
        } else {
          setDonorProfile(null);
          setDonationHistory([]);

          setReceiverRequestsLoading(true);
          setReceiverRequestsError(null);
          try {
            const myRequests = await requests.getReceiverMine();
            setReceiverRequests(myRequests);
          } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to load requests';
            setReceiverRequestsError(message);
          } finally {
            setReceiverRequestsLoading(false);
          }
        }
      } catch (error) {
        console.error('Failed to load donor dashboard data:', error);
      }
    };

    loadDonorData();
  }, [navigate]);

  const handleLogout = () => {
    auth.logout().finally(() => navigate('/login'));
  };

  const openProfileModal = () => {
    if (!user) return;
    setProfileError(null);
    setIsEditingProfile(false);
    setIsBloodGroupDropdownOpen(false);
    setProfileForm(buildProfileForm(user, donorProfile));
    setShowProfileModal(true);
  };

  const handleCancelProfileEdit = () => {
    if (!user) {
      setIsEditingProfile(false);
      return;
    }
    setProfileError(null);
    setProfileForm(buildProfileForm(user, donorProfile));
    setIsBloodGroupDropdownOpen(false);
    setIsEditingProfile(false);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setProfileError(null);

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(profileForm.email.trim())) {
      setProfileError('Please enter a valid email address.');
      return;
    }

    const digitsOnly = profileForm.phone.replace(/\D/g, '');
    if (digitsOnly.length < 8 || digitsOnly.length > 15) {
      setProfileError('Phone number should be 8 to 15 digits.');
      return;
    }

    const normalizedBloodGroup = profileForm.bloodGroup.trim().toUpperCase();
    if (normalizedBloodGroup && !BLOOD_GROUP_OPTIONS.includes(normalizedBloodGroup as (typeof BLOOD_GROUP_OPTIONS)[number])) {
      setProfileError('Please select a valid blood group from suggestions.');
      return;
    }

    try {
      const updatedUser = await auth.updateUser(user.id, {
        email: profileForm.email,
        phone: profileForm.phone,
        address: profileForm.address,
      });
      setUser(updatedUser);

      if (updatedUser.role !== 'receiver') {
        setDonorProfile((prev: any) => ({
          ...(prev || {}),
          blood_group: normalizedBloodGroup || profileForm.bloodGroup,
        }));
      }

      setShowProfileModal(false);
      setIsBloodGroupDropdownOpen(false);
      setIsEditingProfile(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update profile';
      setProfileError(message);
    }
  };

  const handleRegisterEvent = (eventId: string) => {
    setEventRegistrationError(null);
    eventsService.register(eventId)
      .then(() => {
        setEvents((prev) =>
          prev.map((event) =>
            event.id === eventId
              ? { ...event, isRegistered: true, registeredDonors: event.registeredDonors + 1 }
              : event
          )
        );
      })
      .catch((error) => {
        const message = error instanceof Error ? error.message : 'Failed to register for event';
        setEventRegistrationError(message);
      });
  };

  const getEligibilityStatus = () => {
    if (user?.role === 'receiver') {
      return { eligible: true, message: 'Receiver account' };
    }

    if (!donorProfile?.last_donation_date) return { eligible: true, message: 'Eligible to donate' };

    const lastDonationDate = new Date(donorProfile.last_donation_date);
    const today = new Date();
    const daysDiff = Math.floor((today.getTime() - lastDonationDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysDiff >= 90) {
      return { eligible: true, message: 'Eligible to donate' };
    } else {
      const daysRemaining = 90 - daysDiff;
      return { eligible: false, message: `Eligible in ${daysRemaining} days` };
    }
  };

  const eligibility = getEligibilityStatus();

  useEffect(() => {
    if (!user || user.role !== 'receiver') {
      return;
    }

    const sourceDistance = (seed: string, index: number) => {
      const base = seed
        .split('')
        .reduce((acc, char) => acc + char.charCodeAt(0), 0);
      return Number((((base % 17) + 2 + (index % 4) * 0.7)).toFixed(1));
    };

    const loadNearbySources = async () => {
      setNearbyLoading(true);
      setNearbyError(null);

      try {
        const [inventoryResult, donorResult] = await Promise.all([
          inventory.findAvailableBlood(nearbyBloodGroup),
          donors.geteligibleByBloodGroup(nearbyBloodGroup),
        ]);

        const banks: NearbySource[] = (inventoryResult?.available || []).map((entry: any, idx: number) => ({
          id: `bank-${entry.id || idx}`,
          type: 'Blood Bank',
          name: `Hospital ${String(entry.hospital_id || '').slice(0, 8)}`,
          distanceKm: sourceDistance(entry.hospital_id || String(idx), idx),
          unitsAvailable: Number(entry.units_available || 0),
          available: Number(entry.units_available || 0) > 0,
        }));

        const donorSources: NearbySource[] = (donorResult?.donors || []).map((entry: any, idx: number) => ({
          id: `donor-${entry.id || idx}`,
          type: 'Donor',
          name: entry.name || `Verified Donor ${idx + 1}`,
          distanceKm: sourceDistance(entry.user_id || String(idx), idx + 3),
          unitsAvailable: 1,
          available: true,
          phone: entry.phone || 'Not available',
          address: entry.address || 'Address not available',
        }));

        const merged = [...banks, ...donorSources].sort((a, b) => a.distanceKm - b.distanceKm);
        setNearbySources(merged);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to load nearby sources';
        setNearbyError(message);
      } finally {
        setNearbyLoading(false);
      }
    };

    loadNearbySources();
  }, [nearbyBloodGroup, user]);

  const handleRequestBlood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || user.role !== 'receiver') {
      return;
    }

    setIsSubmittingRequest(true);
    setRequestError(null);
    setRequestSuccess(null);

    try {
      await requests.createReceiver({
        blood_group: requestForm.bloodGroup,
        units_required: Number(requestForm.unitsRequired),
        hospital_name: requestForm.hospitalName,
        urgency: requestForm.urgency,
      });

      setRequestSuccess('Blood request submitted successfully.');
      setRequestForm({
        bloodGroup: '',
        unitsRequired: '',
        hospitalName: '',
        urgency: 'normal',
      });
      setIsRequestModalOpen(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to submit request';
      setRequestError(message);
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  if (!user) return null;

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
                RedDrop
              </span>
            </button>

            {/* Navigation Links */}
            <div className="hidden md:flex items-center gap-2 lg:gap-3">
              <button className="inline-flex h-10 items-center justify-center rounded-lg bg-slate-100 px-4 text-sm font-medium text-slate-900 transition-all duration-200 dark:bg-gray-800 dark:text-white">
                Dashboard
              </button>
              <button className="inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-slate-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white">
                Events
              </button>
              <button className="inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-slate-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white">
                History
              </button>
              <button onClick={openProfileModal} className="inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-slate-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white">
                Profile
              </button>
            </div>

            {/* Right Section */}
            <div className="flex items-center gap-3">
              <div className="inline-flex h-7 items-center justify-center rounded-full border border-red-200 bg-red-50 px-3 text-xs font-medium text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
                {user.role === 'receiver' ? 'Receiver' : 'Donor'}
              </div>

              {user.role === 'receiver' && (
                <button
                  onClick={() => {
                    setRequestError(null);
                    setRequestSuccess(null);
                    setIsRequestModalOpen(true);
                  }}
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-red-500 px-5 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:scale-[1.02] hover:bg-red-600 hover:shadow-md"
                >
                  Request Blood
                </button>
              )}

              <SettingsDropdown onProfileClick={openProfileModal} onLogout={handleLogout} profileLabel="My Profile" />

            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-7xl px-6 py-6 space-y-6">
        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-8">
          <div className="absolute inset-0 bg-gradient-to-r from-red-500/10 to-transparent pointer-events-none" />
          <div className="relative flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-4xl font-bold">Welcome, {user.name}!</h1>
                <span className={`px-3 py-1 rounded-full text-sm font-medium border flex items-center gap-1 ${
                  eligibility.eligible
                    ? 'bg-green-500/20 text-green-400 border-green-500/30'
                    : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
                }`}>
                  <Heart className="w-3 h-3" />
                  {eligibility.message}
                </span>
              </div>
              <p className="text-gray-400 text-lg">
                {user.role === 'receiver' ? 'Find blood support and nearby donation events' : 'Your life-saving journey continues'}
              </p>
            </div>
            <div className="text-center">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-red-500/20 to-red-700/20 border-4 border-red-500/30 flex items-center justify-center mb-2">
                <div className="text-center">
                  <div className="text-3xl font-bold text-red-400">{user.role === 'receiver' ? 'RX' : (donorProfile?.blood_group || 'N/A')}</div>
                  <div className="text-xs text-gray-400">{user.role === 'receiver' ? 'Role' : 'Blood Type'}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-6 hover:border-white/20 transition-all duration-300">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center">
                <Droplet className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{donationHistory.length}</p>
                <p className="text-sm text-gray-400">Total Donations</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-6 hover:border-white/20 transition-all duration-300">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center">
                <Heart className="w-6 h-6 text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{donationHistory.length * 3}</p>
                <p className="text-sm text-gray-400">Lives Saved</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-6 hover:border-white/20 transition-all duration-300">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                <Calendar className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{events.filter(e => e.isRegistered).length}</p>
                <p className="text-sm text-gray-400">Upcoming Events</p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1 space-y-6">
            {/* Available Events */}
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-6">
              <div className="mb-6">
                <h2 className="text-2xl font-bold mb-1">Blood Donation Events</h2>
                <p className="text-gray-400">Register for upcoming blood drives</p>
              </div>

              {eventRegistrationError && (
                <div className="mb-4 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                  {eventRegistrationError}
                </div>
              )}

              {events.length === 0 ? (
                <div className="text-center py-12">
                  <Calendar className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <p className="text-gray-400">No events available at the moment</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {events.map((event) => (
                    <div
                      key={event.id}
                      className="rounded-2xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 p-5 hover:border-white/20 transition-all duration-300"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <h3 className="font-bold text-lg">{event.title}</h3>
                        {event.isRegistered ? (
                          <span className="px-2 py-1 rounded-lg bg-green-500/20 text-green-400 text-xs border border-green-500/30 flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            Registered
                          </span>
                        ) : (
                          <span className="px-2 py-1 rounded-lg bg-blue-500/20 text-blue-400 text-xs border border-blue-500/30">
                            Open
                          </span>
                        )}
                      </div>

                      <div className="space-y-2 mb-4">
                        <div className="flex items-center gap-2 text-sm text-gray-400">
                          <Calendar className="w-4 h-4 text-red-400" />
                          {event.date} at {event.time}
                        </div>

                        <div className="flex items-center gap-2 text-sm text-gray-400">
                          <MapPinned className="w-4 h-4 text-red-400" />
                          {event.location}
                        </div>

                        <p className="text-sm text-gray-400">{event.description}</p>
                      </div>

                      {!event.isRegistered && eligibility.eligible && (
                        <button
                          onClick={() => handleRegisterEvent(event.id)}
                          className="w-full py-2 rounded-xl bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 transition-all duration-200 text-sm font-medium"
                        >
                          Register Now
                        </button>
                      )}

                      {!eligibility.eligible && (
                        <div className="text-center py-2 text-sm text-yellow-400">
                          {eligibility.message}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-2 space-y-6">
            {user.role === 'receiver' && (
              <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-6">
                  <div>
                    <h2 className="text-2xl font-bold mb-1">Nearby Blood Banks / Donors</h2>
                    <p className="text-gray-400">Check nearby sources before placing a request</p>
                  </div>

                  <div className="w-full md:w-56">
                    <label className="block text-sm text-gray-300 mb-1">Select Blood Group</label>
                    <div className="relative">
                      <select
                        value={nearbyBloodGroup}
                        onChange={(e) => setNearbyBloodGroup(e.target.value)}
                        className="w-full appearance-none px-3 py-2 pr-10 rounded-lg bg-white/5 border border-white/10 text-gray-100 focus:outline-none focus:border-red-500/50"
                      >
                        <option value="A+" className="bg-gray-900 text-gray-100">A+</option>
                        <option value="A-" className="bg-gray-900 text-gray-100">A-</option>
                        <option value="B+" className="bg-gray-900 text-gray-100">B+</option>
                        <option value="B-" className="bg-gray-900 text-gray-100">B-</option>
                        <option value="AB+" className="bg-gray-900 text-gray-100">AB+</option>
                        <option value="AB-" className="bg-gray-900 text-gray-100">AB-</option>
                        <option value="O+" className="bg-gray-900 text-gray-100">O+</option>
                        <option value="O-" className="bg-gray-900 text-gray-100">O-</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    </div>
                  </div>
                </div>

                <div className="mb-4 flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                  <p className="text-sm text-gray-300">Availability for {nearbyBloodGroup}</p>
                  <span
                    className={`text-xs font-medium px-3 py-1 rounded-full border ${
                      nearbySources.length > 0
                        ? 'border-green-500/30 text-green-300 bg-green-500/10'
                        : 'border-red-500/30 text-red-300 bg-red-500/10'
                    }`}
                  >
                    {nearbySources.length > 0 ? 'Available' : 'Not Available'}
                  </span>
                </div>

                {nearbyLoading && (
                  <div className="p-4 rounded-xl bg-white/5 text-sm text-gray-300">Loading nearby sources...</div>
                )}

                {nearbyError && (
                  <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-sm text-red-300">
                    {nearbyError}
                  </div>
                )}

                {!nearbyLoading && !nearbyError && nearbySources.length === 0 && (
                  <div className="p-4 rounded-xl bg-white/5 text-sm text-gray-400">
                    No nearby blood banks or eligible donors found for this blood group.
                  </div>
                )}

                {!nearbyLoading && !nearbyError && nearbySources.length > 0 && (
                  <div className="space-y-3">
                    <div className="hidden md:grid grid-cols-12 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-gray-300 uppercase tracking-wide">
                      <p className="col-span-6">Nearby Source</p>
                      <p className="col-span-2 text-right">Distance</p>
                      <p className="col-span-2 text-right">Available Units</p>
                      <p className="col-span-2 text-right">Status</p>
                    </div>

                    {nearbySources.slice(0, 6).map((source) => (
                      <div
                        key={source.id}
                        className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 md:grid md:grid-cols-12 md:items-center"
                      >
                        <div className="md:col-span-6">
                          <p className="font-medium text-sm">{source.name}</p>
                          <p className="text-xs text-gray-400">{source.type}</p>
                          {source.type === 'Donor' && (
                            <p className="text-xs text-gray-400 mt-1">
                              {source.phone} • {source.address}
                            </p>
                          )}
                        </div>
                        <p className="md:col-span-2 text-sm text-gray-200 md:text-right mt-2 md:mt-0">
                          <span className="md:hidden text-gray-400 mr-2">Distance:</span>
                          {source.distanceKm} km
                        </p>
                        <p className="md:col-span-2 text-sm text-gray-200 md:text-right mt-1 md:mt-0">
                          <span className="md:hidden text-gray-400 mr-2">Available Units:</span>
                          {source.unitsAvailable}
                        </p>
                        <p className={`md:col-span-2 text-xs md:text-right mt-1 md:mt-0 ${source.available ? 'text-green-300' : 'text-red-300'}`}>
                          {source.available ? 'Available' : 'Not Available'}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {user.role === 'receiver' && (
              <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-6">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold mb-1">My Requests</h2>
                  <p className="text-gray-400">Track status, timeline progress, and fulfilled units</p>
                </div>

                {receiverRequestsLoading && (
                  <div className="p-4 rounded-xl bg-white/5 text-sm text-gray-300">Loading your requests...</div>
                )}

                {receiverRequestsError && (
                  <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-sm text-red-300">
                    {receiverRequestsError}
                  </div>
                )}

                {!receiverRequestsLoading && !receiverRequestsError && receiverRequests.length === 0 && (
                  <div className="p-4 rounded-xl bg-white/5 text-sm text-gray-400">No requests yet. Use Request Blood to create one.</div>
                )}

                {!receiverRequestsLoading && !receiverRequestsError && receiverRequests.length > 0 && (
                  <div className="space-y-4">
                    {receiverRequests.map((requestItem) => (
                      <div key={requestItem.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                          <div>
                            <p className="text-sm font-semibold">{requestItem.blood_group} • {requestItem.units_requested} units requested</p>
                            <p className="text-xs text-gray-400">Hospital: {requestItem.hospital_name}</p>
                          </div>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium border ${
                              requestItem.status === 'fulfilled'
                                ? 'border-green-500/30 text-green-300 bg-green-500/10'
                                : requestItem.status === 'accepted'
                                  ? 'border-blue-500/30 text-blue-300 bg-blue-500/10'
                                  : 'border-yellow-500/30 text-yellow-300 bg-yellow-500/10'
                            }`}
                          >
                            {requestItem.status.charAt(0).toUpperCase() + requestItem.status.slice(1)}
                          </span>
                        </div>

                        <div className="mb-3">
                          <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                            <span>Timeline progress</span>
                            <span>{requestItem.progress_percent}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                requestItem.status === 'fulfilled'
                                  ? 'bg-green-500'
                                  : requestItem.status === 'accepted'
                                    ? 'bg-blue-500'
                                    : 'bg-yellow-500'
                              }`}
                              style={{ width: `${requestItem.progress_percent}%` }}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                          <div className="rounded-lg bg-black/20 border border-white/10 px-3 py-2">
                            <p className="text-xs text-gray-400 mb-1">Units Received</p>
                            <p className="font-medium">{requestItem.units_received}</p>
                          </div>
                          <div className="rounded-lg bg-black/20 border border-white/10 px-3 py-2">
                            <p className="text-xs text-gray-400 mb-1">Date</p>
                            <p className="font-medium">{new Date(requestItem.date).toLocaleDateString()}</p>
                          </div>
                          <div className="rounded-lg bg-black/20 border border-white/10 px-3 py-2">
                            <p className="text-xs text-gray-400 mb-1">Status</p>
                            <p className="font-medium">{requestItem.status.charAt(0).toUpperCase() + requestItem.status.slice(1)}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Donation History */}
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-xl p-6">
              <h2 className="text-xl font-bold mb-6">{user.role === 'receiver' ? 'Activity History' : 'Donation History'}</h2>
              
              <div className="space-y-3">
                {donationHistory.length === 0 && (
                  <div className="p-4 rounded-xl bg-white/5 text-sm text-gray-400">
                    {user.role === 'receiver' ? 'No receiver activity yet.' : 'No donation history yet.'}
                  </div>
                )}
                {donationHistory.map((donation) => (
                  <div
                    key={donation.id}
                    className="flex items-center justify-between p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-all duration-200"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center">
                        <CheckCircle className="w-5 h-5 text-green-400" />
                      </div>
                      <div>
                        <p className="font-medium">{donation.location}</p>
                        <p className="text-sm text-gray-400">{donation.date}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{donation.units} Unit</p>
                      <span className="inline-block px-2 py-1 rounded-lg bg-green-500/20 text-green-400 text-xs border border-green-500/30">
                        {donation.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {isRequestModalOpen && user.role === 'receiver' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-gray-950 p-6">
            <h3 className="text-xl font-bold mb-4">Request Blood</h3>
            <form onSubmit={handleRequestBlood} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-300 mb-1">Blood Group</label>
                <div className="relative">
                  <select
                    value={requestForm.bloodGroup}
                    onChange={(e) => setRequestForm((prev) => ({ ...prev, bloodGroup: e.target.value }))}
                    className="w-full appearance-none px-3 py-2 pr-10 rounded-lg bg-white/5 border border-white/10 text-gray-100 focus:outline-none focus:border-red-500/50"
                    required
                  >
                    <option value="" className="bg-gray-900 text-gray-200">Select blood group</option>
                    <option value="A+" className="bg-gray-900 text-gray-100">A+</option>
                    <option value="A-" className="bg-gray-900 text-gray-100">A-</option>
                    <option value="B+" className="bg-gray-900 text-gray-100">B+</option>
                    <option value="B-" className="bg-gray-900 text-gray-100">B-</option>
                    <option value="AB+" className="bg-gray-900 text-gray-100">AB+</option>
                    <option value="AB-" className="bg-gray-900 text-gray-100">AB-</option>
                    <option value="O+" className="bg-gray-900 text-gray-100">O+</option>
                    <option value="O-" className="bg-gray-900 text-gray-100">O-</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-300 mb-1">Units Required</label>
                <input
                  type="number"
                  min={1}
                  value={requestForm.unitsRequired}
                  onChange={(e) => setRequestForm((prev) => ({ ...prev, unitsRequired: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 focus:outline-none focus:border-red-500/50"
                  placeholder="Enter units"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-gray-300 mb-1">Hospital Name</label>
                <input
                  type="text"
                  value={requestForm.hospitalName}
                  onChange={(e) => setRequestForm((prev) => ({ ...prev, hospitalName: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 focus:outline-none focus:border-red-500/50"
                  placeholder="Enter hospital name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-gray-300 mb-1">Urgency</label>
                <div className="relative">
                  <select
                    value={requestForm.urgency}
                    onChange={(e) => setRequestForm((prev) => ({ ...prev, urgency: e.target.value as 'critical' | 'normal' }))}
                    className="w-full appearance-none px-3 py-2 pr-10 rounded-lg bg-white/5 border border-white/10 text-gray-100 focus:outline-none focus:border-red-500/50"
                    required
                  >
                    <option value="normal" className="bg-gray-900 text-gray-100">Normal</option>
                    <option value="critical" className="bg-gray-900 text-gray-100">Critical</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                </div>
              </div>

              {requestError && <p className="text-sm text-red-400">{requestError}</p>}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsRequestModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-white/15 text-gray-200 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRequest}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white disabled:opacity-60"
                >
                  {isSubmittingRequest ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {requestSuccess && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-300">
          {requestSuccess}
        </div>
      )}

      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-xl font-semibold text-slate-800 dark:text-gray-100">My Profile</h3>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 shadow-sm transition-all duration-200 hover:bg-slate-100 hover:text-slate-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
              >
                <ChevronDown className="h-5 w-5 rotate-45" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-400">Full Name</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-gray-100">{user.name}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-400">Email</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-gray-100">{user.email}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-400">Phone</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-gray-100">{user.phone}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-400">Blood Group</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-gray-100">{user.role === 'receiver' ? 'N/A' : donorProfile?.blood_group || 'Not set'}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-xs uppercase tracking-wide text-slate-400">Address</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-gray-100">{user.address || 'Not available'}</p>
                </div>
              </div>
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingProfile((prev) => {
                      const next = !prev;
                      if (!next) {
                        setIsBloodGroupDropdownOpen(false);
                      }
                      return next;
                    });
                  }}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-transparent px-4 text-sm font-medium text-slate-700 transition-all duration-200 hover:scale-[1.02] hover:bg-slate-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  {isEditingProfile ? 'Hide Edit Profile' : 'Edit Profile'}
                </button>
              </div>
            </div>

            {isEditingProfile && (
              <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm text-slate-500">Full Name</label>
                    <input
                      type="text"
                      value={profileForm.name}
                      disabled
                      className="w-full rounded-lg border border-slate-200 bg-gray-100 px-3 py-2 text-gray-500 cursor-not-allowed dark:border-gray-800 dark:bg-gray-800 dark:text-gray-400"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm text-slate-500">Email</label>
                    <input
                      type="email"
                      value={profileForm.email}
                      onChange={(e) => setProfileForm((prev) => ({ ...prev, email: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 focus:border-red-500/50 focus:outline-none dark:border-gray-800 dark:bg-white/5 dark:text-gray-100"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm text-slate-500">Phone</label>
                    <input
                      type="text"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm((prev) => ({ ...prev, phone: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 focus:border-red-500/50 focus:outline-none dark:border-gray-800 dark:bg-white/5 dark:text-gray-100"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm text-slate-500">Blood Group</label>
                    <div className="relative" ref={bloodGroupDropdownRef}>
                      <button
                        type="button"
                        onClick={() => setIsBloodGroupDropdownOpen((prev) => !prev)}
                        className="flex h-10 w-full items-center justify-between rounded-lg border border-gray-300 bg-white px-4 text-slate-800 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                        aria-haspopup="listbox"
                        aria-expanded={isBloodGroupDropdownOpen}
                      >
                        <span>{profileForm.bloodGroup || 'Select blood group'}</span>
                        <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${isBloodGroupDropdownOpen ? 'rotate-180' : ''}`} />
                      </button>

                      {isBloodGroupDropdownOpen && (
                        <div className="absolute top-full left-0 mt-1 w-full rounded-xl border border-gray-200 bg-white py-2 shadow-lg z-20">
                          {BLOOD_GROUP_OPTIONS.map((group) => {
                            const selected = profileForm.bloodGroup === group;
                            return (
                              <button
                                key={group}
                                type="button"
                                onClick={() => {
                                  setProfileForm((prev) => ({ ...prev, bloodGroup: group }));
                                  setIsBloodGroupDropdownOpen(false);
                                }}
                                className={`w-full cursor-pointer px-4 py-2 text-left ${selected ? 'bg-red-50 text-red-500' : 'text-slate-700 hover:bg-gray-100'}`}
                                role="option"
                                aria-selected={selected}
                              >
                                {group}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-sm text-slate-500">Address</label>
                  <input
                    type="text"
                    value={profileForm.address}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, address: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 focus:border-red-500/50 focus:outline-none dark:border-gray-800 dark:bg-white/5 dark:text-gray-100"
                    required
                  />
                </div>

                {profileError && <p className="text-sm text-red-500">{profileError}</p>}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleCancelProfileEdit}
                    className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-transparent px-4 text-sm font-medium text-slate-700 transition-all duration-200 hover:scale-[1.02] hover:bg-slate-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex h-10 items-center justify-center rounded-lg bg-red-500 px-5 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:scale-[1.02] hover:bg-red-600 hover:shadow-md"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
