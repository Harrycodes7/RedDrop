# RedDrop - Full Stack Setup Guide

## Project Structure

```
redblood/
├── frontend/                  # Vite React application
│   ├── src/
│   │   ├── app/
│   │   │   ├── App.tsx
│   │   │   ├── routes.tsx
│   │   │   ├── components/
│   │   │   └── pages/
│   │   ├── contexts/
│   │   │   └── AuthContext.tsx           # Authentication state management
│   │   ├── services/
│   │   │   └── api.ts                    # API client (created)
│   │   └── styles/
│   ├── package.json
│   ├── vite.config.ts
│   ├── index.html
│   └── README.md
│
├── backend/                    # FastAPI application
│   ├── app/
│   │   ├── main.py                      # FastAPI app entry point (created)
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── security.py
│   │   │   ├── database.py
│   │   │   └── dependencies.py          # Auth guards (created)
│   │   ├── routes/
│   │   │   ├── auth.py                  # Auth routes (created)
│   │   │   ├── donors.py                # Donor routes (created)
│   │   │   ├── hospitals.py             # Hospital routes (created)
│   │   │   ├── inventory.py             # Inventory routes (created)
│   │   │   ├── requests.py              # Request routes (created)
│   │   │   └── alerts.py                # Alert routes (created)
│   │   ├── schemas/
│   │   │   └── schemas.py
│   │   └── models/
│   │       └── database_models.py
│   ├── requirements.txt
│   ├── .env.example                     # Environment template (updated)
│   ├── .env                             # Local config (you create this)
│   ├── start.sh                         # Linux/Mac startup
│   ├── start.bat                        # Windows startup
│   └── README.md
│
└── INTEGRATION.md                       # This file
```

## What's Been Created

### Backend Components ✅
- **Main API** (`backend/app/main.py`)
  - FastAPI application with CORS middleware
  - Health check endpoints
  - Router includes for all modules
  - Startup/shutdown events

- **Route Handlers** (all in `backend/app/routes/`)
  - `auth.py` - Register, login, health check
  - `donors.py` - Donor profiles, donations, eligibility
  - `hospitals.py` - Hospital management
  - `inventory.py` - Blood stock management
  - `requests.py` - Blood request handling
  - `alerts.py` - Emergency alert system

- **Authentication** (`backend/app/core/dependencies.py`)
  - JWT verification guards
  - Role-based access control (donor, hospital, admin)
  - HTTP Bearer token extraction

### Frontend Components ✅
- **API Client** (`frontend/src/services/api.ts`)
  - Type-safe API methods
  - Automatic token injection
  - Error handling
  - LocalStorage integration for tokens

- **Auth Context** (`frontend/src/contexts/AuthContext.tsx`)
  - User state management
  - Login/logout/register functions
  - Error handling
  - Loading states
  - useAuth hook for components

## Setup Instructions

### Step 1: Backend Setup

#### 1.1 Create `.env` File
```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:
```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
JWT_SECRET_KEY=your-generated-secret-key
```

#### 1.2 Generate JWT Secret Key
```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Copy the output to `JWT_SECRET_KEY` in `.env`

#### 1.3 Setup Supabase Database

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Create a new project (or use existing)
3. Go to SQL Editor
4. Create new query
5. Copy contents of `backend/app/models/database_models.py`
6. Execute the SQL to create all tables

**Tables Created:**
- `users` - User authentication
- `donor_profiles` - Donor information
- `hospital_profiles` - Hospital information
- `blood_inventory` - Blood stock
- `blood_requests` - Blood request requests
- `blood_donations` - Donation records
- `emergency_alerts` - Emergency alerts

#### 1.4 Install & Run Backend

**Windows:**
```bash
cd backend
start.bat
```

**Linux/Mac:**
```bash
cd backend
bash start.sh
```

**Manual:**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**Expected Output:**
```
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
✓ RedDrop API started
✓ Environment: development
✓ CORS enabled for: ['http://localhost:3000', 'http://localhost:5173', ...]
```

**Verify API:**
- Health Check: http://localhost:8000/health
- API Docs: http://localhost:8000/docs
- API Info: http://localhost:8000/api/v1/info

### Step 2: Frontend Setup

#### 2.1 Install Dependencies
```bash
cd frontend
npm install
```

#### 2.2 Update App Component

In `frontend/src/app/App.tsx`, wrap with AuthProvider:

```typescript
import { AuthProvider } from '../contexts/AuthContext';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import routes from './routes';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {routes.map((route) => (
            <Route key={route.path} {...route} />
          ))}
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
```

#### 2.3 Create Vite Environment File

Create `frontend/.env`:
```
VITE_API_URL=http://localhost:8000/api/v1
```

#### 2.4 Run Frontend

```bash
cd frontend
npm run dev
```

**Expected Output:**
```
VITE v6.3.5  ready in 123 ms

➜  Local:   http://localhost:5173/
➜  press h to show help
```

Visit: http://localhost:5173

### Step 3: Test Authentication Flow

#### 3.1 Register User (using API documentation)

1. Go to http://localhost:8000/docs
2. Find `POST /api/v1/auth/register`
3. Click "Try it out"
4. Fill in:
   ```json
   {
     "email": "donor@example.com",
     "password": "SecurePassword123!",
     "name": "John Donor",
     "phone": "+1234567890",
     "address": "123 Main St, City",
     "role": "donor"
   }
   ```
5. Click "Execute"

#### 3.2 Login User

1. In Swagger UI, find `POST /api/v1/auth/login`
2. Click "Try it out"
3. Enter:
   ```json
   {
     "email": "donor@example.com",
     "password": "SecurePassword123!"
   }
   ```
4. Copy the `access_token` from response

#### 3.3 Create Donor Profile

1. Find `POST /api/v1/donors/profile`
2. Copy the token into "Token" field at the top
3. Execute with:
   ```json
   {
     "user_id": "uuidfrom-login-response",
     "blood_group": "O+",
     "age": 30,
     "is_eligible": true,
     "health_conditions": "None",
     "verified": false
   }
   ```

### Step 4: Integrate Frontend Components

#### 4.1 Update LoginPage Component

```typescript
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';

export default function LoginPage() {
  const { login, error } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(email, password);
      navigate('/dashboard'); // Redirect based on role
    } catch (err) {
      console.error('Login failed:', err);
    }
  };

  return (
    <form onSubmit={handleLogin}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
      />
      {error && <div className="text-red-500">{error}</div>}
      <button type="submit">Login</button>
    </form>
  );
}
```

#### 4.2 Update SignupPage Component

```typescript
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';

export default function SignupPage() {
  const { register, error } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    phone: '',
    address: '',
    role: 'donor' as const,
  });

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await register(formData);
      // After registration, redirect to login
      navigate('/login');
    } catch (err) {
      console.error('Registration failed:', err);
    }
  };

  return (
    <form onSubmit={handleRegister}>
      {/* Form fields for all formData properties */}
      {error && <div className="text-red-500">{error}</div>}
      <button type="submit">Sign Up</button>
    </form>
  );
}
```

#### 4.3 Add Protected Routes

Create `frontend/src/components/ProtectedRoute.tsx`:

```typescript
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: 'donor' | 'hospital' | 'admin';
}

export default function ProtectedRoute({
  children,
  requiredRole,
}: ProtectedRouteProps) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/" />;
  }

  return <>{children}</>;
}
```

Update `frontend/src/app/routes.tsx`:

```typescript
import { RouteObject } from 'react-router-dom';
import LandingPage from '../pages/LandingPage';
import LoginPage from '../pages/LoginPage';
import SignupPage from '../pages/SignupPage';
import DonorDashboard from '../pages/DonorDashboard';
import HospitalDashboard from '../pages/HospitalDashboard';
import AdminDashboard from '../pages/AdminDashboard';
import ProtectedRoute from '../components/ProtectedRoute';

const routes: RouteObject[] = [
  {
    path: '/',
    element: <LandingPage />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/signup',
    element: <SignupPage />,
  },
  {
    path: '/donor',
    element: (
      <ProtectedRoute requiredRole="donor">
        <DonorDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: '/hospital',
    element: (
      <ProtectedRoute requiredRole="hospital">
        <HospitalDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin',
    element: (
      <ProtectedRoute requiredRole="admin">
        <AdminDashboard />
      </ProtectedRoute>
    ),
  },
];

export default routes;
```

## API Usage Examples

### From Terminal (curl)

```bash
# Register
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email":"user@example.com",
    "password":"SecurePass123!",
    "name":"John",
    "phone":"+1234567890",
    "address":"123 St",
    "role":"donor"
  }'

# Login
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"SecurePass123!"}'

# Use token for authenticated requests
curl -X POST http://localhost:8000/api/v1/donors/profile \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "user_id":"uuid-from-register",
    "blood_group":"O+",
    "age":30,
    "is_eligible":true,
    "verified":false
  }'
```

### From Frontend (TypeScript)

```typescript
import { auth, donors } from '../services/api';

// Register
const user = await auth.register({
  email: 'donor@example.com',
  password: 'SecurePass123!',
  name: 'John',
  phone: '+1234567890',
  address: '123 St',
  role: 'donor',
});

// Login
const authData = await auth.login({
  email: 'donor@example.com',
  password: 'SecurePass123!',
});

// Create donor profile
const profile = await donors.createProfile({
  user_id: authData.user.id,
  blood_group: 'O+',
  age: 30,
  is_eligible: true,
  verified: false,
});
```

## Troubleshooting

### Backend Won't Start
```
Error: Module not found: 'app.main'
```
Solution: Ensure you're in `backend/` directory and Python path is correct.

### CORS Errors
```
Access to XMLHttpRequest has been blocked by CORS policy
```
Solution: Update `CORS_ORIGINS` in `backend/.env` to include your frontend URL.

### Token Invalid
```
401 Unauthorized: Invalid token
```
Solution: Ensure JWT_SECRET_KEY is set correctly and matches between register and login requests.

### Supabase Connection Failed
```
Error: Connection refused
```
Solution: Verify SUPABASE_URL and SUPABASE_KEY are correct in `.env`.

## Development Workflow

1. **Terminal 1 - Backend:**
   ```bash
   cd backend
   start.bat  # or bash start.sh
   ```

2. **Terminal 2 - Frontend:**
   ```bash
   cd frontend
   npm run dev
   ```

3. **Browser:**
   - Frontend: http://localhost:5173
   - API Docs: http://localhost:8000/docs
   - API Health: http://localhost:8000/health

## Performance Monitoring

### API Metrics (FastAPI)
- Automatic HTTP logging
- Request timing information
- Error tracking

### Frontend Performance
- React DevTools
- Network tab in browser DevTools
- LocalStorage inspection for tokens

## Security Checklist

- ✅ JWT token stored in localStorage (consider httpOnly cookies for production)
- ✅ Passwords hashed with bcrypt on backend
- ✅ CORS configured for specific origins
- ✅ Role-based access control implemented
- ✅ HTTP Bearer token authentication
- ✅ Token expiration after 30 minutes

### Production Considerations
- [ ] Switch to httpOnly secure cookies for JWT tokens
- [ ] Add rate limiting on login endpoint
- [ ] Implement email verification for registration
- [ ] Add password reset flow
- [ ] Enable HTTPS for all endpoints
- [ ] Set secure CORS origins
- [ ] Implement audit logging
- [ ] Add 2FA for sensitive operations

## Next Steps

1. ✅ Backend API complete
2. ✅ Frontend API client complete
3. ✅ Authentication context created
4. ⬜ Build dashboard pages (Donor, Hospital, Admin)
5. ⬜ Add donor profile management page
6. ⬜ Add blood request interface
7. ⬜ Add inventory management
8. ⬜ Add emergency alert system
9. ⬜ Add unit tests
10. ⬜ Deploy to production

## Support & Documentation

- **FastAPI Docs:** https://fastapi.tiangolo.com
- **Supabase Docs:** https://supabase.com/docs
- **React Documentation:** https://react.dev
- **Vite Guide:** https://vitejs.dev/guide/
