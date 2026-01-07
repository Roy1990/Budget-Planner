# Backend API Specification for Node.js Conversion

This document describes all the API endpoints your Node.js backend needs to implement to work with the Expo mobile app.

## Base URL
- Development: `http://localhost:8001/api`
- Production: Your Node.js server URL + `/api`

## Authentication Endpoints

### 1. Exchange Session ID for Token
**Endpoint:** `POST /api/auth/exchange-session`

**Headers:**
```
X-Session-ID: <session_id_from_oauth>
```

**Response:** (200 OK)
```json
{
  "id": "user_roy_001",
  "email": "roy@envelopebudget.app",
  "name": "Roy",
  "picture": null,
  "session_token": "jwt_token_here"
}
```

**Description:** 
- Receives session_id from OAuth flow
- Creates/finds user in database
- Returns user data with session_token

---

### 2. Get Current User
**Endpoint:** `GET /api/auth/me`

**Headers:**
```
Authorization: Bearer <session_token>
```

**Response:** (200 OK)
```json
{
  "user_id": "user_roy_001",
  "email": "roy@envelopebudget.app",
  "name": "Roy",
  "picture": null,
  "salary": 50000,
  "salary_date": 1,
  "currency": "INR",
  "created_at": "2025-01-06T10:00:00Z"
}
```

**Error Response:** (401 Unauthorized)
```json
{
  "detail": "Not authenticated"
}
```

---

### 3. Update User Profile
**Endpoint:** `POST /api/auth/update-profile`

**Headers:**
```
Authorization: Bearer <session_token>
Content-Type: application/json
```

**Body:**
```json
{
  "salary": 50000,
  "salary_date": 1
}
```

**Response:** (200 OK)
```json
{
  "message": "Profile updated"
}
```

---

### 4. Logout
**Endpoint:** `POST /api/auth/logout`

**Headers:**
```
Authorization: Bearer <session_token>
```

**Response:** (200 OK)
```json
{
  "message": "Logged out"
}
```

**Description:**
- Invalidates the session token
- Removes session from database

---

## MongoDB Schema

### Users Collection
```javascript
{
  user_id: String,        // Custom ID (not MongoDB _id)
  email: String,
  name: String,
  picture: String,        // Optional
  salary: Number,         // Optional
  salary_date: Number,    // Optional (1-31)
  currency: String,       // Default: "INR"
  created_at: Date
}
```

### User Sessions Collection
```javascript
{
  user_id: String,        // References users.user_id
  session_token: String,  // JWT token
  expires_at: Date,       // Token expiration
  created_at: Date
}
```

---

## Important Notes

### 1. MongoDB _id Field
**Always exclude MongoDB's `_id` field from queries:**
```javascript
// Node.js example
const user = await db.collection('users').findOne(
  { user_id: userId },
  { projection: { _id: 0 } }  // Exclude _id
);
```

### 2. CORS Configuration
Enable CORS for mobile app access:
```javascript
app.use(cors({
  origin: '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Session-ID']
}));
```

### 3. JWT Token
- Use 7-day expiration
- Include user_id in payload
- Sign with secure secret key

### 4. Error Handling
Return consistent error format:
```json
{
  "detail": "Error message here"
}
```

---

## Testing Your Backend

### Test Authentication Flow:
```bash
# 1. Create test user
curl -X POST http://localhost:8001/api/auth/exchange-session \
  -H "X-Session-ID: test_session_123"

# 2. Get user data
curl -X GET http://localhost:8001/api/auth/me \
  -H "Authorization: Bearer <your_token>"

# 3. Update profile
curl -X POST http://localhost:8001/api/auth/update-profile \
  -H "Authorization: Bearer <your_token>" \
  -H "Content-Type: application/json" \
  -d '{"salary": 50000, "salary_date": 1}'

# 4. Logout
curl -X POST http://localhost:8001/api/auth/logout \
  -H "Authorization: Bearer <your_token>"
```

---

## Frontend Integration

The Expo app is already configured to work with these endpoints. No changes needed to the frontend code!

**API Base URL is set in:** `/app/frontend/.env`
```
EXPO_PUBLIC_BACKEND_URL=http://your-nodejs-server.com
```

---

## Recommended Node.js Packages

```json
{
  "express": "^4.18.0",
  "mongodb": "^6.0.0",
  "jsonwebtoken": "^9.0.0",
  "cors": "^2.8.5",
  "dotenv": "^16.0.0",
  "axios": "^1.6.0"
}
```

---

## Minimal Node.js Server Structure

```javascript
const express = require('express');
const { MongoClient } = require('mongodb');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// MongoDB connection
const client = new MongoClient(process.env.MONGO_URL);
const db = client.db(process.env.DB_NAME);

// Authentication middleware
const authenticate = async (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ detail: 'Not authenticated' });
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const session = await db.collection('user_sessions').findOne(
      { session_token: token },
      { projection: { _id: 0 } }
    );
    
    if (!session || new Date(session.expires_at) < new Date()) {
      return res.status(401).json({ detail: 'Session expired' });
    }
    
    const user = await db.collection('users').findOne(
      { user_id: session.user_id },
      { projection: { _id: 0 } }
    );
    
    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ detail: 'Invalid token' });
  }
};

// Routes
app.post('/api/auth/exchange-session', async (req, res) => {
  // Implement session exchange
});

app.get('/api/auth/me', authenticate, async (req, res) => {
  res.json(req.user);
});

app.post('/api/auth/update-profile', authenticate, async (req, res) => {
  // Implement profile update
});

app.post('/api/auth/logout', authenticate, async (req, res) => {
  // Implement logout
});

app.listen(8001, () => {
  console.log('Server running on port 8001');
});
```

---

## Data Flow

```
Mobile App (Expo)
    ↓
    ↓ HTTP Request
    ↓
Node.js Backend (Express)
    ↓
    ↓ Query
    ↓
MongoDB Database
```

---

## Security Checklist

- [ ] Use environment variables for secrets
- [ ] Implement rate limiting
- [ ] Validate all inputs
- [ ] Use HTTPS in production
- [ ] Set secure JWT expiration
- [ ] Hash sensitive data
- [ ] Implement proper error handling
- [ ] Add request logging

---

Good luck with your Node.js backend! The mobile app is ready to connect. 🚀
