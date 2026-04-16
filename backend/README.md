# RedDrop Backend - Setup & Integration Guide

## Project Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                 # FastAPI application entry point
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py           # Configuration & environment settings
│   │   ├── security.py         # JWT & password utilities
│   │   ├── database.py         # Supabase client initialization
│   │   └── dependencies.py     # Authentication guards & middleware
│   ├── routes/
│   │   ├── __init__.py
│   │   ├── auth.py             # Authentication routes (login, register)
│   │   ├── donors.py           # Donor management routes
│   │   ├── hospitals.py        # Hospital management routes
│   │   ├── inventory.py        # Blood inventory routes
│   │   ├── requests.py         # Blood request routes
│   │   └── alerts.py           # Emergency alert routes
│   ├── schemas/
│   │   ├── __init__.py
│   │   └── schemas.py          # Pydantic validation models
│   └── models/
│       ├── __init__.py
│       └── database_models.py  # SQL database definitions
├── requirements.txt             # Python dependencies
├── .env.example                 # Environment template
├── .env                         # Local environment (create from example)
├── start.sh                     # Linux/Mac startup script
├── start.bat                    # Windows startup script
└── README.md                    # This file
```

## Setup Instructions

### 1. Prerequisites
- Python 3.8 or higher
- Supabase account (free tier available at https://supabase.com)
- Supabase project created

### 2. Environment Setup

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Fill in your Supabase credentials in `.env`:
   ```
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```

3. Generate a secure JWT secret:
   ```bash
   python -c "import secrets; print(secrets.token_urlsafe(32))"
   ```
   
   Add it to `.env`:
   ```
   JWT_SECRET_KEY=your-generated-secret
   ```

### 3. Database Setup in Supabase

1. Go to Supabase SQL Editor
2. Paste the contents of `app/models/database_models.py`
3. Run the SQL to create all tables and indexes

Alternatively, you can use Supabase's migration system:
```bash
supabase db push
```

### 4. Install Dependencies

```bash
# Using pip
pip install -r requirements.txt

# Or using virtual environment (recommended)
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 5. Start the API Server

**Windows:**
```bash
start.bat
```

**Linux/Mac:**
```bash
bash start.sh
```

**Manual:**
```bash
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at `http://localhost:8000`

## API Documentation

Once the server is running:
- **Interactive Docs (Swagger UI):** http://localhost:8000/docs
- **Alternative Docs (ReDoc):** http://localhost:8000/redoc
- **API Info:** http://localhost:8000/api/v1/info
- **Health Check:** http://localhost:8000/health

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout
- `POST /api/v1/auth/refresh` - Refresh token (optional)

### Donors
- `POST /api/v1/donors/profile` - Create donor profile
- `GET /api/v1/donors/profile/{user_id}` - Get donor profile
- `POST /api/v1/donors/donation` - Record donation
- `GET /api/v1/donors/donations/{donor_id}` - Get donation history
- `GET /api/v1/donors/eligible-by-blood-group/{blood_group}` - Find eligible donors

### Hospitals
- `POST /api/v1/hospitals/profile` - Create hospital profile
- `GET /api/v1/hospitals/profile/{user_id}` - Get hospital profile
- `GET /api/v1/hospitals/` - List verified hospitals
- `PUT /api/v1/hospitals/profile/{hospital_id}` - Update hospital profile

### Blood Inventory
- `POST /api/v1/inventory/` - Create inventory entry
- `GET /api/v1/inventory/hospital/{hospital_id}` - Get hospital inventory
- `GET /api/v1/inventory/blood-group/{blood_group}` - Find available blood supply
- `PUT /api/v1/inventory/{inventory_id}` - Update inventory

### Blood Requests
- `POST /api/v1/requests/` - Create blood request
- `GET /api/v1/requests/{request_id}` - Get request details
- `GET /api/v1/requests/hospital/{hospital_id}` - Get hospital's requests
- `PUT /api/v1/requests/{request_id}/status` - Update request status
- `GET /api/v1/requests/status/pending` - Get all pending requests

### Emergency Alerts
- `POST /api/v1/alerts/` - Create emergency alert
- `GET /api/v1/alerts/active` - Get active alerts
- `GET /api/v1/alerts/{alert_id}` - Get alert details
- `PUT /api/v1/alerts/{alert_id}/status` - Update alert status
- `GET /api/v1/alerts/blood-group/{blood_group}` - Get alerts by blood group

## Authentication

Include JWT token in request headers:
```
Authorization: Bearer YOUR_JWT_TOKEN
```

### Example Login Flow
```bash
# 1. Register
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "donor@example.com",
    "password": "secure_password",
    "name": "John Doe",
    "phone": "+1234567890",
    "address": "123 Main St",
    "role": "donor"
  }'

# 2. Login
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "donor@example.com",
    "password": "secure_password"
  }'

# Response:
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user": {
    "id": "uuid",
    "email": "donor@example.com",
    "name": "John Doe",
    "role": "donor",
    ...
  }
}

# 3. Use token for authenticated requests
curl -X POST http://localhost:8000/api/v1/donors/profile \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "user_id": "uuid",
    "blood_group": "O+",
    "age": 30,
    "is_eligible": true,
    "verified": false
  }'
```

## Frontend Integration

The frontend is configured to communicate with the backend at:
- Development: `http://localhost:8000`

Update the frontend API client in `frontend/src/app/services/api.ts` or similar:
```typescript
const API_BASE_URL = process.env.VITE_API_URL || 'http://localhost:8000/api/v1';

// Example API call
async function login(email: string, password: string) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return response.json();
}
```

## Development Tips

### Enable Debug Logging
Add to `.env`:
```
LOG_LEVEL=DEBUG
```

### CORS Issues
If frontend can't access backend, update `CORS_ORIGINS` in `.env`:
```
CORS_ORIGINS=["http://localhost:3000", "http://localhost:5173"]
```

### Hot Reload
The development server includes auto-reload:
- Edit any `.py` file
- Changes apply automatically
- No restart needed

### Database Queries
View Supabase data:
1. Open Supabase Dashboard
2. Navigate to SQL Editor
3. Run queries to inspect data

## Production Deployment

### Pre-deployment Checklist
- [ ] Set `ENVIRONMENT=production` in `.env`
- [ ] Use secure JWT_SECRET_KEY (40+ chars)
- [ ] Configure production CORS_ORIGINS
- [ ] Enable HTTPS for all endpoints
- [ ] Set up environment variables on server
- [ ] Create Supabase backup
- [ ] Test all API endpoints

### Deployment Options
- **Vercel:** `pip install vercel` + configuration
- **Railway:** Push to GitHub, connect repo
- **Render:** Similar to Railway, git-based deployment
- **AWS:** EC2 + RDS/Supabase + ALB
- **Self-hosted:** VPS with Docker + Nginx

## Troubleshooting

### Import Errors
```bash
# Reinstall dependencies
pip install --upgrade -r requirements.txt
```

### Supabase Connection Issues
- Verify `SUPABASE_URL` and `SUPABASE_KEY` in `.env`
- Check Supabase project is active
- Ensure Supabase API is available

### JWT Errors
- Generate new JWT secret: `python -c "import secrets; print(secrets.token_urlsafe(32))"`
- Update `JWT_SECRET_KEY` in `.env`

### CORS Errors
- Update `CORS_ORIGINS` in `.env` to include frontend URL
- Restart server for changes to take effect

## Testing API Endpoints

### Using curl
```bash
# Health check
curl http://localhost:8000/health

# API info
curl http://localhost:8000/api/v1/info

# Register (no auth required)
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test","name":"Test","phone":"1234","address":"123 St","role":"donor"}'
```

### Using Postman
1. Import API into Postman
2. Set environment variable `BASE_URL = http://localhost:8000`
3. Use `POST /api/v1/auth/login` to get token
4. Set `Authorization` header: `Bearer YOUR_TOKEN`
5. Test other endpoints

## Next Steps

1. ✅ Backend API created
2. ⬜ Create frontend API service client
3. ⬜ Integrate authentication with frontend
4. ⬜ Build frontend pages for each role (donor, hospital, admin)
5. ⬜ Add unit tests for API routes
6. ⬜ Set up CI/CD pipeline
7. ⬜ Deploy to production

## Support

For issues or questions:
- Check FastAPI docs: https://fastapi.tiangolo.com
- Supabase docs: https://supabase.com/docs
- Create an issue in your repository
