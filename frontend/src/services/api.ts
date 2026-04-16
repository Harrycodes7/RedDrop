/**
 * RedDrop API Client
 * Frontend service for communicating with RedDrop backend
 */

const API_BASE_URL =
  ((import.meta as any).env?.VITE_API_URL?.trim() || '/api/v1');

// ============================================================================
// Types
// ============================================================================

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: UserResponse;
}

export interface UserResponse {
  id: string;
  email: string;
  name: string;
  phone: string;
  address: string;
  role: 'donor' | 'hospital' | 'receiver' | 'admin';
  created_at: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ForgotPasswordRequest {
  email: string;
  new_password: string;
}

export interface UserUpdateRequest {
  name?: string;
  phone?: string;
  address?: string;
  email?: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  phone: string;
  address: string;
  role: 'donor' | 'hospital' | 'receiver' | 'admin';
}

export interface DonorProfile {
  user_id: string;
  blood_group: string;
  age: number;
  is_eligible: boolean;
  health_conditions?: string;
  verified: boolean;
}

export interface HospitalProfile {
  id: string;
  user_id: string;
  hospital_name: string;
  license_id: string;
  bed_count: number;
  verified: boolean;
  emergency_contact: string;
}

export interface BloodInventory {
  hospital_id: string;
  blood_group: string;
  units_available: number;
  units_reserved: number;
  expiry_date: string;
  status: 'available' | 'reserved' | 'expired';
}

export interface BloodRequest {
  hospital_id: string;
  blood_group: string;
  units_needed: number;
  urgency: 'routine' | 'urgent' | 'emergency';
  patient_info: string;
  reason: string;
}

export interface ReceiverBloodRequest {
  blood_group: string;
  units_required: number;
  hospital_name: string;
  urgency: 'critical' | 'normal';
}

export interface ReceiverRequestTimelineItem {
  id: string;
  blood_group: string;
  units_requested: number;
  units_received: number;
  hospital_name: string;
  date: string;
  status: 'pending' | 'accepted' | 'fulfilled';
  progress_percent: number;
}

export interface EmergencyAlert {
  hospital_id: string;
  blood_group: string;
  units_needed: number;
  priority_level: number;
  message: string;
}

export interface AdminOverviewResponse {
  stats: {
    totalDonors: number;
    activeDonors: number;
    totalHospitals: number;
    verifiedHospitals: number;
    totalDonations: number;
    pendingRequests: number;
    completedRequests?: number;
  };
  donors: any[];
  hospitals: any[];
  inventory: any[];
  activity: Array<{ month: string; donations: number; requests: number }>;
  bloodGroups: Array<{ group: string; count: number }>;
  eventRegistrations: Array<{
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
  }>;
  bloodRequests?: Array<{
    id: string;
    hospitalId: string;
    hospitalName: string;
    bloodGroup: string;
    unitsNeeded: number;
    status: 'pending' | 'accepted' | 'completed';
    createdAt: string;
  }>;
}

export interface ReportBloodGroupStat {
  group: string;
  count: number;
}

export interface ReportTrendPoint {
  month: string;
  donations: number;
}

export interface BaseReportResponse {
  role: 'admin' | 'hospital';
  month: number;
  year: number;
  totalDonations: number;
  totalDonors: number;
  totalRequests: number;
  completedDonations: number;
  bloodGroupStats: ReportBloodGroupStat[];
  monthlyTrend: ReportTrendPoint[];
}

export interface HospitalReportResponse extends BaseReportResponse {
  hospitalId: string;
  hospitalName: string;
  totalBloodCollected: number;
  totalEventsConducted: number;
  totalDonorsRegistered: number;
  pendingRequests: number;
  completedRequests: number;
}

export type ReportsResponse = BaseReportResponse | HospitalReportResponse;

export interface BloodEvent {
  hospital_id: string;
  title: string;
  event_date: string;
  location: string;
  description: string;
  expected_donors: number;
}

export interface BloodEventResponse extends BloodEvent {
  id: string;
  registered_donors: number;
  status: 'active' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
}

export interface BloodEventRegistrationResponse {
  id: string;
  event_id: string;
  event_title: string;
  hospital_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  user_phone: string;
  user_address: string;
  user_role: string;
  blood_group: string | null;
  donated: boolean;
  donated_units: number;
  donation_marked_at: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================================================
// Utility Functions
// ============================================================================

function getAuthHeader(): HeadersInit {
  const token = localStorage.getItem('access_token');
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
  };
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({
      detail: response.statusText,
    }));
    throw new Error(error.detail || `API Error: ${response.status}`);
  }
  return response.json();
}

// ============================================================================
// Authentication Endpoints
// ============================================================================

export const auth = {
  /**
   * Register a new user
   */
  async register(data: RegisterRequest): Promise<UserResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  /**
   * Login user and get JWT token
   */
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    const result = await handleResponse<AuthResponse>(response);
    localStorage.setItem('access_token', result.access_token);
    localStorage.setItem('user', JSON.stringify(result.user));
    return result;
  },

  /**
   * Reset password using email
   */
  async forgotPassword(payload: ForgotPasswordRequest): Promise<{ message: string }> {
    const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  async updateUser(userId: string, payload: UserUpdateRequest): Promise<UserResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/user/${userId}`, {
      method: 'PUT',
      headers: getAuthHeader(),
      body: JSON.stringify(payload),
    });
    const result = await handleResponse<UserResponse>(response);
    localStorage.setItem('user', JSON.stringify(result));
    return result;
  },

  /**
   * Logout user
   */
  async logout(): Promise<void> {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: getAuthHeader(),
      });
    } catch (error) {
      console.error('Logout error:', error);
    }
  },

  /**
   * Get current logged-in user
   */
  getUser(): UserResponse | null {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!localStorage.getItem('access_token');
  },

  /**
   * Get stored auth token
   */
  getToken(): string | null {
    return localStorage.getItem('access_token');
  },
};

// ============================================================================
// Donor Endpoints
// ============================================================================

export const donors = {
  /**
   * Create donor profile
   */
  async createProfile(profile: DonorProfile): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/donors/profile`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(profile),
    });
    return handleResponse(response);
  },

  /**
   * Get donor profile
   */
  async getProfile(userId: string): Promise<DonorProfile> {
    const response = await fetch(`${API_BASE_URL}/donors/profile/${userId}`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  /**
   * Record a blood donation
   */
  async recordDonation(data: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/donors/donation`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  /**
   * Get donor's donation history
   */
  async getDonationHistory(donorId: string): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/donors/donations/${donorId}`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  /**
   * Get eligible donors by blood group
   */
  async geteligibleByBloodGroup(bloodGroup: string): Promise<any> {
    const response = await fetch(
      `${API_BASE_URL}/donors/eligible-by-blood-group/${bloodGroup}`,
      { headers: getAuthHeader() }
    );
    return handleResponse(response);
  },
};

// ============================================================================
// Hospital Endpoints
// ============================================================================

export const hospitals = {
  /**
   * Create hospital profile
   */
  async createProfile(profile: HospitalProfile): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/hospitals/profile`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(profile),
    });
    return handleResponse(response);
  },

  /**
   * Get hospital profile
   */
  async getProfile(userId: string): Promise<HospitalProfile> {
    const response = await fetch(`${API_BASE_URL}/hospitals/profile/${userId}`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  /**
   * List all verified hospitals
   */
  async listVerified(): Promise<HospitalProfile[]> {
    const response = await fetch(`${API_BASE_URL}/hospitals/`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  /**
   * Update hospital profile
   */
  async updateProfile(hospitalId: string, data: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/hospitals/profile/${hospitalId}`, {
      method: 'PUT',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },
};

// ============================================================================
// Blood Inventory Endpoints
// ============================================================================

export const inventory = {
  /**
   * Get hospital's blood inventory
   */
  async getByHospital(hospitalId: string): Promise<BloodInventory[]> {
    const response = await fetch(`${API_BASE_URL}/inventory/hospital/${hospitalId}`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  /**
   * Find hospitals with available blood group
   */
  async findAvailableBlood(bloodGroup: string): Promise<any> {
    const response = await fetch(
      `${API_BASE_URL}/inventory/blood-group/${bloodGroup}`,
      { headers: getAuthHeader() }
    );
    return handleResponse(response);
  },

  /**
   * Create inventory entry
   */
  async create(data: BloodInventory): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/inventory/`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  /**
   * Update inventory
   */
  async update(inventoryId: string, data: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/inventory/${inventoryId}`, {
      method: 'PUT',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },
};

// ============================================================================
// Blood Request Endpoints
// ============================================================================

export const requests = {
  /**
   * Create receiver blood request
   */
  async createReceiver(data: ReceiverBloodRequest): Promise<any> {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(`${API_BASE_URL}/requests/receiver`, {
        method: 'POST',
        headers: getAuthHeader(),
        body: JSON.stringify(data),
        signal: controller.signal,
      });
      return handleResponse(response);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new Error('Request timed out. Please check backend server and try again.');
      }
      throw error;
    } finally {
      window.clearTimeout(timeoutId);
    }
  },

  /**
   * Get current receiver's requests
   */
  async getReceiverMine(): Promise<ReceiverRequestTimelineItem[]> {
    const response = await fetch(`${API_BASE_URL}/requests/receiver/mine`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  /**
   * Create blood request
   */
  async create(data: BloodRequest): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/requests/`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  /**
   * Get blood request details
   */
  async get(requestId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/requests/${requestId}`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  /**
   * Get all requests for a hospital
   */
  async getByHospital(hospitalId: string): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/requests/hospital/${hospitalId}`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  /**
   * Update request status
   */
  async updateStatus(requestId: string, status: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/requests/${requestId}`, {
      method: 'PUT',
      headers: getAuthHeader(),
      body: JSON.stringify({ status }),
    });
    return handleResponse(response);
  },

  /**
   * Get all pending requests
   */
  async getPending(): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/requests/status/pending`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  /**
   * Get all requests, optionally filtered by status
   */
  async getAll(status?: 'pending' | 'accepted' | 'completed'): Promise<any[]> {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    const response = await fetch(`${API_BASE_URL}/requests/${query}`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },
};

// ============================================================================
// Emergency Alert Endpoints
// ============================================================================

export const alerts = {
  /**
   * Create emergency alert
   */
  async create(data: EmergencyAlert): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/alerts/`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  /**
   * Get all active alerts
   */
  async getActive(): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/alerts/active`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  /**
   * Get alert details
   */
  async get(alertId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/alerts/${alertId}`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  /**
   * Update alert status
   */
  async updateStatus(alertId: string, status: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/alerts/${alertId}/status`, {
      method: 'PUT',
      headers: getAuthHeader(),
      body: JSON.stringify({ status }),
    });
    return handleResponse(response);
  },

  /**
   * Get alerts by blood group
   */
  async getByBloodGroup(bloodGroup: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/alerts/blood-group/${bloodGroup}`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },
};

// ============================================================================
// Admin Endpoints
// ============================================================================

export const admin = {
  async getOverview(): Promise<AdminOverviewResponse> {
    const response = await fetch(`${API_BASE_URL}/admin/overview`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },
};

// ============================================================================
// Reports Endpoints
// ============================================================================

export const reports = {
  async get(month?: number, year?: number): Promise<ReportsResponse> {
    const params = new URLSearchParams();
    if (month) params.set('month', String(month));
    if (year) params.set('year', String(year));
    const query = params.toString();
    const response = await fetch(`${API_BASE_URL}/reports${query ? `?${query}` : ''}`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },
};

// ============================================================================
// Events Endpoints
// ============================================================================

export const events = {
  async create(data: BloodEvent): Promise<BloodEventResponse> {
    const response = await fetch(`${API_BASE_URL}/events/`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  async getActive(): Promise<BloodEventResponse[]> {
    const response = await fetch(`${API_BASE_URL}/events/active`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  async getByHospital(hospitalId: string): Promise<BloodEventResponse[]> {
    const response = await fetch(`${API_BASE_URL}/events/hospital/${hospitalId}`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  async update(eventId: string, data: Partial<BloodEvent>): Promise<BloodEventResponse> {
    const response = await fetch(`${API_BASE_URL}/events/${eventId}`, {
      method: 'PUT',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  async remove(eventId: string): Promise<{ message: string }> {
    const response = await fetch(`${API_BASE_URL}/events/${eventId}`, {
      method: 'DELETE',
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  async register(eventId: string): Promise<BloodEventRegistrationResponse> {
    const response = await fetch(`${API_BASE_URL}/events/${eventId}/register`, {
      method: 'POST',
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  async getRegistrationsByEvent(eventId: string): Promise<BloodEventRegistrationResponse[]> {
    const response = await fetch(`${API_BASE_URL}/events/${eventId}/registrations`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  async markRegistrationDonated(registrationId: string): Promise<BloodEventRegistrationResponse> {
    const response = await fetch(`${API_BASE_URL}/events/registrations/${registrationId}/donated`, {
      method: 'POST',
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  async getRegistrationsByHospital(hospitalId: string): Promise<BloodEventRegistrationResponse[]> {
    const response = await fetch(`${API_BASE_URL}/events/hospital/${hospitalId}/registrations`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },

  async getMyRegistrations(): Promise<BloodEventRegistrationResponse[]> {
    const response = await fetch(`${API_BASE_URL}/events/registrations/mine`, {
      headers: getAuthHeader(),
    });
    return handleResponse(response);
  },
};

// ============================================================================
// Health Check
// ============================================================================

export async function healthCheck(): Promise<any> {
  const response = await fetch(`${API_BASE_URL.replace('/api/v1', '')}/health`);
  return handleResponse(response);
}

// ============================================================================
// API Info
// ============================================================================

export async function getApiInfo(): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/info`);
  return handleResponse(response);
}
