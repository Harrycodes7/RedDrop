import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Bell,
  Calendar,
  CheckCircle,
  Droplet,
  Edit,
  LogOut,
  MapPinned,
  Plus,
  X,
  AlertTriangle,
  Clock,
  CheckCheck,
  Filter,
  MessageCircle,
  Send,
  Users,
} from 'lucide-react';
import SettingsDropdown from '../components/dashboard/SettingsDropdown';
import {
  alerts,
  auth,
  events as eventsService,
  hospitals,
  inventory as inventoryService,
  requests as requestsService,
  UserResponse,
  BloodEventRegistrationResponse,
} from '../../services/api';

type InventoryStatus = 'sufficient' | 'low' | 'critical';
type EventStatus = 'active' | 'completed' | 'cancelled';

interface DashboardEvent {
  id: string;
  title: string;
  eventDateIso: string;
  location: string;
  description: string;
  expectedDonors: number;
  registeredDonors: number;
  status: EventStatus;
}

interface EventFormState {
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
  expectedDonors: string;
}

interface ProfileFormState {
  name: string;
  email: string;
  phone: string;
  address: string;
  hospital_name: string;
  license_id: string;
  emergency_contact: string;
  bed_count: string;
}

interface BloodInventoryCard {
  bloodGroup: string;
  units: number;
  status: InventoryStatus;
}

interface NotificationItem {
  id: string;
  type: 'warning' | 'critical';
  message: string;
  bloodGroup?: string;
}

interface BloodInventoryViewItem {
  type: string;
  units: number;
}

const buttonStyles = {
  primary:
    'inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-red-500 px-5 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:scale-[1.02] hover:bg-red-600 hover:shadow-md dark:bg-red-500 dark:hover:bg-red-600',
  primarySmall:
    'inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-red-500 px-4 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:scale-[1.02] hover:bg-red-600 hover:shadow-md dark:bg-red-500 dark:hover:bg-red-600',
  secondary:
    'inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-transparent px-4 text-sm font-medium text-slate-700 transition-all duration-200 hover:scale-[1.02] hover:bg-slate-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800',
  icon:
    'inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 shadow-sm transition-all duration-200 hover:scale-[1.02] hover:bg-slate-100 hover:text-slate-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white',
  nav:
    'inline-flex h-10 items-center justify-center rounded-lg px-3 text-sm font-medium transition-all duration-200 hover:bg-slate-100 dark:hover:bg-gray-800',
  status:
    'inline-flex h-7 items-center justify-center rounded-full px-3 text-xs font-medium shadow-none',
};

interface BloodInventoryTone {
  badge: string;
  strip: string;
  badgeClass: string;
  fillClass: string;
  labelClass: string;
}

const BLOOD_GROUP_ORDER = ['A+', 'B+', 'O+', 'AB+', 'A-', 'B-', 'O-', 'AB-'];

const DEFAULT_BLOOD_INVENTORY: BloodInventoryViewItem[] = [
  { type: 'A+', units: 25 },
  { type: 'B+', units: 18 },
  { type: 'O+', units: 40 },
  { type: 'AB+', units: 10 },
  { type: 'A-', units: 5 },
  { type: 'B-', units: 3 },
  { type: 'O-', units: 2 },
  { type: 'AB-', units: 1 },
];

function isRegistrationDonated(registration: Partial<BloodEventRegistrationResponse>) {
  const donatedValue = registration.donated as unknown;

  if (typeof donatedValue === 'boolean') {
    return donatedValue;
  }

  if (typeof donatedValue === 'string') {
    return donatedValue.toLowerCase() === 'true';
  }

  return Boolean(registration.donation_marked_at) || Number(registration.donated_units || 0) > 0;
}

function isReceiverRegistration(registration: BloodEventRegistrationResponse) {
  return (registration.user_role || '').toLowerCase() === 'receiver';
}

function getBloodInventoryTone(units: number) {
  if (units < 5) {
    return {
      badge: 'Critical',
      strip: 'bg-[#DC2626]',
      badgeClass: 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-red-500/20 dark:text-red-200',
      fillClass: 'bg-[#DC2626]',
      labelClass: 'text-slate-400 dark:text-gray-400',
    };
  }

  if (units < 10) {
    return {
      badge: 'Low',
      strip: 'bg-[#EF4444]',
      badgeClass: 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-red-500/20 dark:text-red-200',
      fillClass: 'bg-[#EF4444]',
      labelClass: 'text-slate-400 dark:text-gray-400',
    };
  }

  if (units <= 20) {
    return {
      badge: 'Medium',
      strip: 'bg-[#F59E0B]',
      badgeClass: 'bg-[#FEF3C7] text-[#92400E] dark:bg-amber-500/20 dark:text-amber-200',
      fillClass: 'bg-[#F59E0B]',
      labelClass: 'text-slate-400 dark:text-gray-400',
    };
  }

  return {
    badge: 'Safe',
    strip: 'bg-[#22C55E]',
    badgeClass: 'bg-[#DCFCE7] text-[#166534] dark:bg-emerald-500/20 dark:text-emerald-200',
    fillClass: 'bg-[#22C55E]',
    labelClass: 'text-slate-400 dark:text-gray-400',
  };
}

function BloodCard({ bloodGroup, units }: { bloodGroup: string; units: number }) {
  const tone = getBloodInventoryTone(units);
  const progressWidth = Math.min((units / 50) * 100, 100);

  return (
    <article className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-200 hover:scale-[1.02] hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
      <div className={`absolute inset-x-0 top-0 h-1 ${tone.strip}`} />
      <div className="flex items-start justify-between gap-3 pt-1">
        <div>
          <p className={`text-xs font-medium uppercase tracking-wide ${tone.labelClass}`}>
            Blood Type
          </p>
          <h3 className="mt-1 text-3xl font-semibold tracking-tight text-slate-800 dark:text-gray-100">
            {bloodGroup}
          </h3>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${tone.badgeClass}`}
        >
          {tone.badge}
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-4">
        <div>
          <p className="text-2xl font-semibold text-slate-800 dark:text-gray-100">{units} Units</p>
          <p className="text-sm text-slate-500 dark:text-gray-400">Available units</p>
        </div>
        <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500 dark:bg-gray-800 dark:text-gray-300">
          Max 50 units
        </div>
      </div>

      <div className="mt-5">
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-gray-800">
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${tone.fillClass}`}
            style={{ width: `${progressWidth}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-slate-400 dark:text-gray-400">
          <span>Stock</span>
          <span>{Math.round(progressWidth)}%</span>
        </div>
      </div>
    </article>
  );
}

const emptyEventForm: EventFormState = {
  title: '',
  date: '',
  time: '',
  location: '',
  description: '',
  expectedDonors: '',
};

export default function HospitalDashboard() {
  const navigate = useNavigate();

  const eventsSectionRef = useRef<HTMLDivElement | null>(null);

  const [user, setUser] = useState<UserResponse | null>(null);
  const [hospitalProfile, setHospitalProfile] = useState<any>(null);
  const [isLoadingData, setIsLoadingData] = useState(true);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [events, setEvents] = useState<DashboardEvent[]>([]);
  const [bloodInventory, setBloodInventory] = useState<BloodInventoryCard[]>([]);
  const [eventRegistrations, setEventRegistrations] = useState<BloodEventRegistrationResponse[]>([]);
  const [bloodRequests, setBloodRequests] = useState<any[]>([]);
  const [markingRegistrationId, setMarkingRegistrationId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'events' | 'requests'>('events');

  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventForm, setEventForm] = useState<EventFormState>(emptyEventForm);

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState<ProfileFormState>({
    name: '',
    email: '',
    phone: '',
    address: '',
    hospital_name: '',
    license_id: '',
    emergency_contact: '',
    bed_count: '0',
  });

  const [actionError, setActionError] = useState<string | null>(null);

  const hospitalName = hospitalProfile?.hospital_name || user?.name || 'Hospital';
  const hospitalEmail = user?.email || 'Not available';
  const hospitalPhone = user?.phone || hospitalProfile?.emergency_contact || 'Not available';
  const hospitalLicense = hospitalProfile?.license_id || 'Not available';
  const hospitalAddress = user?.address || 'Not available';
  const hospitalInitials = hospitalName
    .split(' ')
    .map((part: string) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const mapEventResponse = (event: any): DashboardEvent => ({
    id: event.id,
    title: event.title,
    eventDateIso: event.event_date,
    location: event.location,
    description: event.description,
    expectedDonors: event.expected_donors,
    registeredDonors: event.registered_donors,
    status: event.status,
  });

  const loadHospitalData = useCallback(
    async (showLoader: boolean) => {
      const storedUser = auth.getUser();
      if (!storedUser) {
        navigate('/login');
        return;
      }

      setUser(storedUser);
      if (showLoader) {
        setIsLoadingData(true);
      }

      try {
        const profile = await hospitals.getProfile(storedUser.id);
        setHospitalProfile(profile);

        const [inventoryData, activeAlerts, hospitalEvents, hospitalRequests] = await Promise.all([
          inventoryService.getByHospital(profile.id),
          alerts.getActive(),
          eventsService.getByHospital(profile.id),
          requestsService.getByHospital(profile.id),
        ]);

        const registrations = await eventsService.getRegistrationsByHospital(profile.id);

        setBloodInventory(
          inventoryData.map((item: any) => ({
            bloodGroup: item.blood_group,
            units: item.units_available,
            status: item.status as InventoryStatus,
          }))
        );

        setNotifications(
          activeAlerts
            .filter((item: any) => item.hospital_id === profile.id)
            .map((item: any) => ({
              id: item.id,
              type: item.priority_level >= 4 ? 'critical' : 'warning',
              message: item.message,
              bloodGroup: item.blood_group,
            }))
        );

        setEvents(hospitalEvents.map(mapEventResponse));
        setEventRegistrations(registrations);
        setBloodRequests(hospitalRequests);
      } catch (error) {
        console.error('Failed to load hospital dashboard data:', error);
      } finally {
        if (showLoader) {
          setIsLoadingData(false);
        }
      }
    },
    [navigate]
  );

  useEffect(() => {
    loadHospitalData(true);

    const intervalId = window.setInterval(() => {
      loadHospitalData(false);
    }, 10000);

    return () => window.clearInterval(intervalId);
  }, [loadHospitalData]);

  const openCreateEventModal = () => {
    setEditingEventId(null);
    setEventForm(emptyEventForm);
    setActionError(null);
    setShowEventModal(true);
  };

  const openEditEventModal = (event: DashboardEvent) => {
    const dt = new Date(event.eventDateIso);
    const date = dt.toISOString().slice(0, 10);
    const time = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;

    setEditingEventId(event.id);
    setEventForm({
      title: event.title,
      date,
      time,
      location: event.location,
      description: event.description,
      expectedDonors: String(event.expectedDonors),
    });
    setActionError(null);
    setShowEventModal(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);

    if (!hospitalProfile?.id) {
      setActionError('Hospital profile is missing.');
      return;
    }

    try {
      const eventDateTime = new Date(`${eventForm.date}T${eventForm.time}`);
      const payload = {
        hospital_id: hospitalProfile.id,
        title: eventForm.title,
        event_date: eventDateTime.toISOString(),
        location: eventForm.location,
        description: eventForm.description,
        expected_donors: Number(eventForm.expectedDonors),
      };

      if (editingEventId) {
        await eventsService.update(editingEventId, payload);
      } else {
        await eventsService.create(payload);
      }

      setShowEventModal(false);
      setEventForm(emptyEventForm);
      setEditingEventId(null);
      await loadHospitalData(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save event';
      setActionError(message);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    try {
      await eventsService.remove(eventId);
      await loadHospitalData(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete event';
      setActionError(message);
    }
  };

  const handleMarkDonated = async (registrationId: string) => {
    setMarkingRegistrationId(registrationId);
    try {
      const updatedRegistration = await eventsService.markRegistrationDonated(registrationId);
      setEventRegistrations((previous) =>
        previous.map((registration) =>
          registration.id === registrationId
            ? {
                ...registration,
                ...updatedRegistration,
                donated: true,
                donated_units: updatedRegistration.donated_units ?? registration.donated_units ?? 1,
                donation_marked_at:
                  updatedRegistration.donation_marked_at ?? registration.donation_marked_at ?? new Date().toISOString(),
              }
            : registration
        )
      );

      await loadHospitalData(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to mark donation';
      setActionError(message);
    } finally {
      setMarkingRegistrationId(null);
    }
  };

  const handleRequestStatus = async (requestId: string, nextStatus: 'accepted' | 'completed') => {
    try {
      await requestsService.updateStatus(requestId, nextStatus);
      await loadHospitalData(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update request';
      setActionError(message);
    }
  };

  const openProfileModal = () => {
    setProfileForm({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      address: user?.address || '',
      hospital_name: hospitalProfile?.hospital_name || '',
      license_id: hospitalProfile?.license_id || '',
      emergency_contact: hospitalProfile?.emergency_contact || user?.phone || '',
      bed_count: String(hospitalProfile?.bed_count ?? 0),
    });
    setActionError(null);
    setIsEditingProfile(false);
    setShowProfileModal(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);

    if (!user?.id || !hospitalProfile?.id) {
      setActionError('Profile is not ready yet.');
      return;
    }

    try {
      const updatedUser = await auth.updateUser(user.id, {
        name: profileForm.name,
        email: profileForm.email,
        phone: profileForm.phone,
        address: profileForm.address,
      });

      await hospitals.updateProfile(hospitalProfile.id, {
        hospital_name: profileForm.hospital_name,
        license_id: profileForm.license_id,
        emergency_contact: profileForm.emergency_contact,
        bed_count: Number(profileForm.bed_count || '0'),
      });

      setUser(updatedUser);
      setShowProfileModal(false);
      await loadHospitalData(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update profile';
      setActionError(message);
    }
  };

  const dismissNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const getStatusColor = (status: InventoryStatus) => {
    switch (status) {
      case 'sufficient':
        return 'from-green-500/20 to-green-600/20 border-green-500/30';
      case 'low':
        return 'from-yellow-500/20 to-yellow-600/20 border-yellow-500/30';
      default:
        return 'from-red-500/20 to-red-600/20 border-red-500/30';
    }
  };

  const getStatusTextColor = (status: InventoryStatus) => {
    switch (status) {
      case 'sufficient':
        return 'text-green-400';
      case 'low':
        return 'text-yellow-400';
      default:
        return 'text-red-400';
    }
  };

  const scrollTo = (target: 'events') => {
    if (target === 'events') {
      eventsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const sortedEvents = useMemo(
    () => [...events].sort((a, b) => new Date(a.eventDateIso).getTime() - new Date(b.eventDateIso).getTime()),
    [events]
  );

  const donorRegistrations = useMemo(
    () => eventRegistrations.filter((registration) => !isReceiverRegistration(registration)),
    [eventRegistrations]
  );

  const receiverRegistrations = useMemo(
    () => eventRegistrations.filter((registration) => isReceiverRegistration(registration)),
    [eventRegistrations]
  );

  const totalInventoryUnits = useMemo(
    () => bloodInventory.reduce((sum, item) => sum + item.units, 0),
    [bloodInventory]
  );

  const inventoryView = useMemo(
    () =>
      BLOOD_GROUP_ORDER.map((bloodGroup) => {
        const existing = bloodInventory.find((item) => item.bloodGroup === bloodGroup);
        const fallback = DEFAULT_BLOOD_INVENTORY.find((item) => item.type === bloodGroup);

        return {
          type: bloodGroup,
          units: existing?.units ?? fallback?.units ?? 0,
        };
      }),
    [bloodInventory]
  );

  const handleLogout = () => {
    auth.logout().finally(() => navigate('/login'));
  };

  return (
    <div className="app-shell relative overflow-hidden bg-[#F8FAFC] text-slate-800 dark:bg-[#0B1220] dark:text-gray-200">
      <div className="absolute inset-0 app-grid-overlay opacity-30" />
      <div className="ambient-orb h-72 w-72 bg-red-500/10 -left-24 -top-16 dark:bg-red-500/20" />
      <div className="ambient-orb h-64 w-64 bg-orange-500/8 -right-16 top-32 dark:bg-orange-500/15" />

      <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-xl dark:border-gray-800 dark:bg-black/30">
        <div className="mx-auto max-w-7xl px-6 py-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-3 cursor-pointer text-left transition-opacity hover:opacity-90"
              aria-label="Go to landing page"
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center shadow-lg shadow-red-500/30">
                <Droplet className="w-6 h-6 fill-white" />
              </div>
              <span className="font-bold text-xl text-slate-800 dark:bg-gradient-to-r dark:from-white dark:to-gray-400 dark:bg-clip-text dark:text-transparent">RedDrop</span>
            </button>

            <div className="flex items-center gap-8">
              <button className={`${buttonStyles.nav} bg-slate-100 text-slate-900 dark:bg-gray-800 dark:text-white`}>Dashboard</button>
              <button onClick={() => scrollTo('events')} className={`${buttonStyles.nav} text-slate-400 hover:text-slate-700 dark:text-gray-400 dark:hover:text-white`}>Events</button>
              <button onClick={() => navigate('/hospital/reports')} className={`${buttonStyles.nav} text-slate-400 hover:text-slate-700 dark:text-gray-400 dark:hover:text-white`}>Reports</button>
              <button onClick={openProfileModal} className={`${buttonStyles.nav} text-slate-400 hover:text-slate-700 dark:text-gray-400 dark:hover:text-white`}>Profile</button>
            </div>

            <div className="flex items-center gap-3">
              <div className={`${buttonStyles.status} bg-red-50 border border-red-200 text-red-600 dark:bg-red-500/10 dark:border-red-500/20 dark:text-red-300`}>Hospital</div>

              <SettingsDropdown onProfileClick={openProfileModal} onLogout={handleLogout} profileLabel="Hospital Information" />
            </div>
          </div>
        </div>
      </nav>

      <main className="relative z-10 max-w-7xl mx-auto px-6 py-6 space-y-6">
        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm backdrop-blur-xl dark:border-gray-800 dark:bg-gray-900 lg:p-8">
          <div className="absolute inset-0 bg-gradient-to-r from-red-50 to-transparent pointer-events-none dark:from-red-500/10" />
          <div className="relative flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-4xl font-semibold tracking-tight text-slate-800 dark:text-gray-100">{hospitalName}</h1>
                <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-sm font-medium border border-emerald-200 flex items-center gap-1 dark:bg-green-500/20 dark:text-green-300 dark:border-green-500/30">
                  <CheckCircle className="w-3 h-3" />
                  Verified
                </span>
              </div>
              <p className="text-slate-500 text-lg dark:text-gray-400">Blood Bank Command Center</p>
              {isLoadingData && <p className="text-sm text-slate-400 mt-2 dark:text-gray-500">Refreshing data...</p>}
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={openCreateEventModal} className={buttonStyles.primary}>
              <Plus className="w-5 h-5" />
              Create Event
              </button>
            </div>
          </div>

          <div className="relative mt-8 rounded-3xl border border-slate-200 bg-slate-50 p-5 dark:border-gray-800 dark:bg-gray-950/40">
            <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400 dark:text-gray-400">Blood stock snapshot</p>
                <h2 className="text-lg font-semibold text-slate-800 dark:text-gray-100">Available units by blood group</h2>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button className={buttonStyles.secondary}>
                  Add Units
                </button>
                <button className={buttonStyles.primary}>
                  Update Stock
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {inventoryView.map((item) => (
                <BloodCard key={item.type} bloodGroup={item.type} units={item.units} />
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1 space-y-6">
            <div ref={eventsSectionRef} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm backdrop-blur-xl dark:border-gray-800 dark:bg-gray-900">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-semibold mb-1 text-slate-800 dark:text-gray-100">Blood Donation Events</h2>
                  <p className="text-slate-500 dark:text-gray-400">Real-time events from database</p>
                </div>
              </div>

              <div className="space-y-4">
                {sortedEvents.map((event) => {
                  const dt = new Date(event.eventDateIso);
                  return (
                    <div key={event.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 shadow-sm transition-all duration-200 hover:scale-[1.02] hover:shadow-md dark:border-gray-800 dark:bg-gray-950/40">
                      <div className="flex items-start justify-between mb-4 gap-2">
                        <h3 className="font-semibold text-base text-slate-800 dark:text-gray-100">{event.title}</h3>
                        <span className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-700 text-xs border border-emerald-200 dark:bg-green-500/20 dark:text-green-300 dark:border-green-500/30">{event.status}</span>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-gray-400">
                          <Calendar className="w-4 h-4 text-red-500" />
                          {dt.toLocaleDateString()} at {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>

                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-gray-400">
                          <MapPinned className="w-4 h-4 text-red-500" />
                          {event.location}
                        </div>

                        <p className="text-sm leading-6 text-slate-500 dark:text-gray-400">{event.description}</p>

                        <div className="pt-3 border-t border-slate-200 dark:border-gray-800">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs text-slate-400 dark:text-gray-400">Registration Progress</span>
                            <span className="text-xs font-medium text-slate-700 dark:text-gray-200">{event.registeredDonors}/{event.expectedDonors}</span>
                          </div>
                          <div className="h-2 bg-slate-200 rounded-full overflow-hidden dark:bg-gray-800">
                            <div className="h-full bg-red-500 transition-all duration-500" style={{ width: `${event.expectedDonors ? (event.registeredDonors / event.expectedDonors) * 100 : 0}%` }} />
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2">
                          <button onClick={() => openEditEventModal(event)} className={buttonStyles.secondary}>
                            <Edit className="w-4 h-4" />
                            Edit
                          </button>
                          <button onClick={() => handleDeleteEvent(event.id)} className={`${buttonStyles.icon} text-red-500 hover:text-red-600 dark:text-red-300 dark:hover:text-red-200`}>
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm backdrop-blur-xl dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-slate-800 dark:text-gray-100">Active Alerts</h2>
                <span className="px-3 py-1 rounded-full bg-red-50 text-red-600 text-xs font-medium border border-red-200 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/30">{notifications.length}</span>
              </div>

              <div className="space-y-3">
                {notifications.map((notification) => (
                  <div key={notification.id} className={`p-4 rounded-xl border ${notification.type === 'critical' ? 'bg-red-50 border-red-200 dark:bg-red-500/10 dark:border-red-500/25' : 'bg-amber-50 border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/25'}`}>
                    <div className="flex items-start gap-3">
                      <div className="flex-1">
                        <p className="font-medium text-sm text-slate-800 dark:text-gray-100">{notification.message}</p>
                        {notification.bloodGroup && <p className="text-xs text-slate-500 mt-1 dark:text-gray-400">Blood Group: {notification.bloodGroup}</p>}
                      </div>
                      <button onClick={() => dismissNotification(notification.id)} className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition-all duration-200 hover:scale-[1.02] hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="md:col-span-2 space-y-6">
            <div>
              <div className="mb-4">
                <h2 className="text-2xl font-semibold text-slate-800 dark:text-gray-100">Blood Inventory</h2>
                <p className="text-slate-500 dark:text-gray-400">Real-time stock levels by blood group</p>
              </div>

              <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 dark:border-gray-800 dark:bg-gray-950/40">
                  <p className="text-xs uppercase tracking-wide text-slate-400">Total units</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-800 dark:text-gray-100">{totalInventoryUnits}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 dark:border-gray-800 dark:bg-gray-950/40">
                  <p className="text-xs uppercase tracking-wide text-slate-400">Blood groups tracked</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-800 dark:text-gray-100">{inventoryView.length}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 dark:border-gray-800 dark:bg-gray-950/40">
                  <p className="text-xs uppercase tracking-wide text-slate-400">Low stock alerts</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-800 dark:text-gray-100">
                    {inventoryView.filter((item) => item.units < 10).length}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                {inventoryView.map((item) => (
                  <BloodCard key={`inventory-${item.type}`} bloodGroup={item.type} units={item.units} />
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm backdrop-blur-xl dark:border-gray-800 dark:bg-gray-900">
              <div className="mb-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('events')}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === 'events'
                      ? 'bg-red-500 text-white'
                      : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                  }`}
                >
                  Event Registrations
                  <span className={`rounded-full px-2 py-0.5 text-xs ${activeTab === 'events' ? 'bg-white/25 text-white' : 'bg-white text-slate-600 dark:bg-gray-700 dark:text-gray-200'}`}>
                    {donorRegistrations.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('requests')}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === 'requests'
                      ? 'bg-red-500 text-white'
                      : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                  }`}
                >
                  Blood Requests
                  <span className={`rounded-full px-2 py-0.5 text-xs ${activeTab === 'requests' ? 'bg-white/25 text-white' : 'bg-white text-slate-600 dark:bg-gray-700 dark:text-gray-200'}`}>
                    {bloodRequests.length + receiverRegistrations.length}
                  </span>
                </button>
              </div>

              {activeTab === 'requests' && (
                <div className="animate-in fade-in-50 duration-200">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="text-2xl font-semibold mb-1 text-slate-800 dark:text-gray-100">Blood Requests</h2>
                      <p className="text-slate-500 dark:text-gray-400">Accept receiver requests and fulfill hospital requests</p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-medium border border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/25">
                      {bloodRequests.length}
                    </span>
                  </div>

                  {bloodRequests.length === 0 && receiverRegistrations.length === 0 ? (
                    <div className="text-center py-10 text-slate-400 dark:text-gray-400">
                      No requests yet.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {receiverRegistrations.length > 0 && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-slate-800 dark:text-gray-100">Receiver Requests</h3>
                            <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-medium border border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/25">
                              {receiverRegistrations.length}
                            </span>
                          </div>

                          {receiverRegistrations.map((registration) => (
                            <div key={registration.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950/40">
                              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                                <div>
                                  <p className="font-semibold text-slate-800 dark:text-gray-100">{registration.event_title}</p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <p className="text-sm text-slate-500 dark:text-gray-400">{registration.user_name} • receiver</p>
                                    <span className="px-2 py-1 rounded-full bg-blue-100 text-blue-700 text-xs border border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/25">
                                      Receiver request
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-400 mt-1 dark:text-gray-500">{registration.user_email} • {registration.user_phone}</p>
                                </div>
                                <div className="text-right flex flex-col items-end gap-2">
                                  <p className="text-sm font-medium text-slate-700 dark:text-gray-200">Blood Group: {registration.blood_group || 'N/A'}</p>
                                  <p className="text-xs text-slate-400 dark:text-gray-400">{new Date(registration.created_at).toLocaleString()}</p>
                                </div>
                              </div>
                              <div className="mt-3 text-sm text-slate-500 dark:text-gray-400">
                                {registration.user_address}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="space-y-3">
                      {bloodRequests.map((requestItem) => (
                        <div key={requestItem.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950/40">
                          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                            <div>
                              <p className="font-semibold text-slate-800 dark:text-gray-100">{requestItem.blood_group} • {requestItem.units_needed} units</p>
                              <p className="text-sm text-slate-500 mt-1 dark:text-gray-400">{requestItem.patient_info}</p>
                              <p className="text-xs text-slate-400 mt-1 dark:text-gray-500">{requestItem.reason}</p>
                            </div>
                            <div className="text-right flex flex-col items-end gap-2">
                              <span
                                className={`px-2 py-1 rounded-full text-xs border ${
                                  requestItem.status === 'completed'
                                    ? 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-green-500/20 dark:text-green-300 dark:border-green-500/25'
                                    : requestItem.status === 'accepted'
                                      ? 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/25'
                                      : 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-yellow-500/20 dark:text-yellow-300 dark:border-yellow-500/25'
                                }`}
                              >
                                {requestItem.status}
                              </span>
                              <p className="text-xs text-slate-400 dark:text-gray-400">{new Date(requestItem.created_at).toLocaleString()}</p>
                              {requestItem.status === 'pending' && (
                                <button
                                  onClick={() => handleRequestStatus(requestItem.id, 'accepted')}
                                  className="inline-flex h-9 items-center justify-center rounded-lg bg-red-500 px-4 text-xs font-medium text-white shadow-sm transition-all duration-200 hover:scale-[1.02] hover:bg-red-600 hover:shadow-md"
                                >
                                  Accept Request
                                </button>
                              )}
                              {requestItem.status === 'accepted' && (
                                <button
                                  onClick={() => handleRequestStatus(requestItem.id, 'completed')}
                                  className="inline-flex h-9 items-center justify-center rounded-lg bg-red-500 px-4 text-xs font-medium text-white shadow-sm transition-all duration-200 hover:scale-[1.02] hover:bg-red-600 hover:shadow-md"
                                >
                                  Mark Fulfilled
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'events' && (
                <div className="animate-in fade-in-50 duration-200">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="text-2xl font-semibold mb-1 text-slate-800 dark:text-gray-100">Event Registrations</h2>
                      <p className="text-slate-500 dark:text-gray-400">Donors registered for hospital events</p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-red-50 text-red-600 text-xs font-medium border border-red-200 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/30">
                      {eventRegistrations.length}
                    </span>
                  </div>

                  {donorRegistrations.length === 0 ? (
                    <div className="text-center py-10 text-slate-400 dark:text-gray-400">
                      No event registrations yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {donorRegistrations.map((registration) => {
                        const donated = isRegistrationDonated(registration);

                        return (
                        <div key={registration.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950/40">
                          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                            <div>
                              <p className="font-semibold text-slate-800 dark:text-gray-100">{registration.event_title}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <p className="text-sm text-slate-500 dark:text-gray-400">{registration.user_name} • {registration.user_role}</p>
                                {donated ? (
                                  <span className="px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs border border-emerald-200 dark:bg-green-500/20 dark:text-green-300 dark:border-green-500/25">
                                    Donated
                                  </span>
                                ) : (
                                  <span className="px-2 py-1 rounded-full bg-amber-100 text-amber-700 text-xs border border-amber-200 dark:bg-yellow-500/20 dark:text-yellow-300 dark:border-yellow-500/25">
                                    Pending donation
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-400 mt-1 dark:text-gray-500">{registration.user_email} • {registration.user_phone}</p>
                            </div>
                            <div className="text-right flex flex-col items-end gap-2">
                              <p className="text-sm font-medium text-slate-700 dark:text-gray-200">Blood Group: {registration.blood_group || 'N/A'}</p>
                              <p className="text-xs text-slate-400 dark:text-gray-400">{new Date(registration.created_at).toLocaleString()}</p>
                              {!donated && (
                                <button
                                  onClick={() => handleMarkDonated(registration.id)}
                                  disabled={markingRegistrationId === registration.id}
                                  className="inline-flex h-9 items-center justify-center rounded-lg bg-red-500 px-4 text-xs font-medium text-white shadow-sm transition-all duration-200 hover:scale-[1.02] hover:bg-red-600 hover:shadow-md"
                                >
                                  {markingRegistrationId === registration.id ? 'Marking...' : 'Mark Donated'}
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="mt-3 text-sm text-slate-500 dark:text-gray-400">
                            {registration.user_address}
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {showEventModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="rounded-3xl border border-slate-200 bg-white backdrop-blur-xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-slate-800 dark:text-gray-100">{editingEventId ? 'Edit Event' : 'Create Blood Donation Event'}</h2>
              <button onClick={() => setShowEventModal(false)} className={buttonStyles.icon}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Event Title</label>
                <input type="text" value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:border-red-500/50 focus:outline-none dark:bg-white/5 dark:border-gray-800 dark:text-gray-100" required />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Date</label>
                  <input type="date" value={eventForm.date} onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:border-red-500/50 focus:outline-none dark:bg-white/5 dark:border-gray-800 dark:text-gray-100" required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Time</label>
                  <input type="time" value={eventForm.time} onChange={(e) => setEventForm({ ...eventForm, time: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:border-red-500/50 focus:outline-none dark:bg-white/5 dark:border-gray-800 dark:text-gray-100" required />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Location</label>
                <input type="text" value={eventForm.location} onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:border-red-500/50 focus:outline-none dark:bg-white/5 dark:border-gray-800 dark:text-gray-100" required />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <input type="text" value={eventForm.description} onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:border-red-500/50 focus:outline-none dark:bg-white/5 dark:border-gray-800 dark:text-gray-100" required />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Expected Donors</label>
                <input type="number" value={eventForm.expectedDonors} onChange={(e) => setEventForm({ ...eventForm, expectedDonors: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:border-red-500/50 focus:outline-none dark:bg-white/5 dark:border-gray-800 dark:text-gray-100" required />
              </div>

              {actionError && <p className="text-sm text-red-500">{actionError}</p>}

              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowEventModal(false)} className={`${buttonStyles.secondary} flex-1`}>
                  Cancel
                </button>
                <button type="submit" className={`${buttonStyles.primary} flex-1`}>
                  {editingEventId ? 'Save Changes' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showProfileModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="rounded-3xl border border-slate-200 bg-white backdrop-blur-xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-slate-800 dark:text-gray-100">Hospital Information</h2>
              <button onClick={() => setShowProfileModal(false)} className={buttonStyles.icon}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 mb-6">
              <h3 className="text-lg font-semibold text-slate-800 dark:text-gray-100 mb-4">Hospital Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-400">Hospital Name</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-gray-100">{hospitalName}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-400">Email</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-gray-100">{hospitalEmail}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-400">Phone</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-gray-100">{hospitalPhone}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-400">License ID</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-gray-100">{hospitalLicense}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-xs uppercase tracking-wide text-slate-400">Address</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-gray-100">{hospitalAddress}</p>
                </div>
              </div>
              <div className="mt-4">
                <button type="button" onClick={() => setIsEditingProfile((prev) => !prev)} className={buttonStyles.secondary}>
                  {isEditingProfile ? 'Hide Edit Form' : 'Edit Information'}
                </button>
              </div>
            </div>

            {isEditingProfile && (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Contact Name</label>
                  <input type="text" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:border-red-500/50 focus:outline-none dark:bg-white/5 dark:border-gray-800 dark:text-gray-100" required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Email</label>
                  <input type="email" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:border-red-500/50 focus:outline-none dark:bg-white/5 dark:border-gray-800 dark:text-gray-100" required />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Phone</label>
                  <input type="text" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:border-red-500/50 focus:outline-none dark:bg-white/5 dark:border-gray-800 dark:text-gray-100" required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Emergency Contact</label>
                  <input type="text" value={profileForm.emergency_contact} onChange={(e) => setProfileForm({ ...profileForm, emergency_contact: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:border-red-500/50 focus:outline-none dark:bg-white/5 dark:border-gray-800 dark:text-gray-100" required />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Address</label>
                <input type="text" value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:border-red-500/50 focus:outline-none dark:bg-white/5 dark:border-gray-800 dark:text-gray-100" required />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Hospital Name</label>
                  <input type="text" value={profileForm.hospital_name} onChange={(e) => setProfileForm({ ...profileForm, hospital_name: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:border-red-500/50 focus:outline-none dark:bg-white/5 dark:border-gray-800 dark:text-gray-100" required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">License ID</label>
                  <input type="text" value={profileForm.license_id} onChange={(e) => setProfileForm({ ...profileForm, license_id: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:border-red-500/50 focus:outline-none dark:bg-white/5 dark:border-gray-800 dark:text-gray-100" required />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Bed Count</label>
                <input type="number" min="0" value={profileForm.bed_count} onChange={(e) => setProfileForm({ ...profileForm, bed_count: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:border-red-500/50 focus:outline-none dark:bg-white/5 dark:border-gray-800 dark:text-gray-100" required />
              </div>

              {actionError && <p className="text-sm text-red-500">{actionError}</p>}

              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowProfileModal(false)} className={`${buttonStyles.secondary} flex-1`}>
                  Cancel
                </button>
                <button type="submit" className={`${buttonStyles.primary} flex-1`}>
                  Save Profile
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
