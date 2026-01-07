# Node.js Backend Setup Guide

This guide will help you replace the Python backend with Node.js.

## 📋 Prerequisites

- Node.js 18+ installed
- MongoDB running (locally or cloud)
- npm or yarn package manager

## 🚀 Quick Start

### 1. Create Node.js Backend Folder

```bash
cd /app/backend-nodejs
npm init -y
```

### 2. Install Dependencies

```bash
npm install express mongodb jsonwebtoken cors dotenv axios
npm install --save-dev nodemon
```

### 3. Create `.env` File

Create `/app/backend-nodejs/.env`:

```env
# MongoDB
MONGO_URL=mongodb://localhost:27017
DB_NAME=envelope_budget

# JWT Secret (generate a random string)
JWT_SECRET=your-super-secret-jwt-key-here

# Server
PORT=8001
NODE_ENV=development

# OAuth (if using Emergent Auth)
OAUTH_API_URL=https://demobackend.emergentagent.com
```

### 4. Create `server.js`

See the example implementation in `BACKEND_API_SPECIFICATION.md`

### 5. Update `package.json`

```json
{
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  }
}
```

### 6. Run Your Server

```bash
npm run dev
```

Server will start on `http://localhost:8001`

## 🔗 Connect Mobile App to Node.js Backend

### Update Frontend Configuration

The frontend is already configured! Just ensure your Node.js server is running on port 8001.

If you need to change the backend URL, update:

**File:** `/app/frontend/.env`
```env
EXPO_PUBLIC_BACKEND_URL=http://localhost:8001
# or
EXPO_PUBLIC_BACKEND_URL=https://your-nodejs-server.com
```

## 📁 Recommended Project Structure

```
/app
├── backend-nodejs/          (Your new Node.js backend)
│   ├── server.js           (Main server file)
│   ├── routes/
│   │   └── auth.js         (Auth routes)
│   ├── middleware/
│   │   └── authenticate.js (Auth middleware)
│   ├── models/
│   │   └── User.js         (User model)
│   ├── .env
│   └── package.json
│
├── backend/                 (Original Python - can delete later)
│   └── server.py
│
└── frontend/                (Mobile app - no changes needed!)
    └── ...
```

## 🔧 Implementation Checklist

- [ ] Install Node.js and dependencies
- [ ] Create server.js with Express
- [ ] Implement authentication middleware
- [ ] Create 4 API endpoints (see BACKEND_API_SPECIFICATION.md)
- [ ] Connect to MongoDB
- [ ] Test with curl/Postman
- [ ] Update frontend .env if needed
- [ ] Test mobile app connection

## 🧪 Testing Your Backend

### 1. Test Health Check
```bash
curl http://localhost:8001/
```

### 2. Test Authentication
```bash
# Create test session
curl -X POST http://localhost:8001/api/auth/exchange-session \
  -H "X-Session-ID: test_session_123"
```

### 3. Test Protected Route
```bash
curl -X GET http://localhost:8001/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## 🐛 Troubleshooting

### MongoDB Connection Issues
```javascript
// Add connection error handling
const client = new MongoClient(process.env.MONGO_URL);

client.connect()
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB connection error:', err));
```

### CORS Issues
```javascript
// Enable CORS for all origins in development
const cors = require('cors');
app.use(cors({
  origin: '*',
  credentials: true
}));
```

### Port Already in Use
```bash
# Kill process on port 8001
lsof -ti:8001 | xargs kill -9
```

## 📦 Deployment Options

### Option 1: Heroku
```bash
heroku create your-app-name
git push heroku main
```

### Option 2: DigitalOcean
- Create a Droplet
- Install Node.js
- Clone your repo
- Run with PM2

### Option 3: AWS EC2
- Launch EC2 instance
- Install Node.js
- Set up Nginx reverse proxy
- Use PM2 for process management

### Option 4: Vercel (Serverless)
```bash
vercel deploy
```

## 🔐 Production Checklist

- [ ] Use environment variables for all secrets
- [ ] Enable HTTPS
- [ ] Add rate limiting
- [ ] Implement request logging
- [ ] Add input validation
- [ ] Set up error monitoring (Sentry)
- [ ] Use PM2 for process management
- [ ] Set up database backups
- [ ] Configure firewall rules
- [ ] Use connection pooling for MongoDB

## 📚 Helpful Resources

- Express.js: https://expressjs.com/
- MongoDB Node.js Driver: https://mongodb.github.io/node-mongodb-native/
- JWT: https://jwt.io/
- CORS: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS

## 🎯 What's Already Done

✅ Mobile app (Expo) is complete
✅ Frontend makes standard REST API calls
✅ All UI/UX is implemented
✅ Local storage working
✅ QR scanner integrated
✅ Budget validation logic

**You only need to implement 4 backend endpoints!** Everything else is ready.

## ⚡ Pro Tips

1. **Use nodemon** for development - auto-restarts on file changes
2. **Use PM2** for production - keeps your server running
3. **Test endpoints** before connecting mobile app
4. **Keep MongoDB schemas** exactly as specified
5. **Don't modify frontend** - it's already configured

Good luck! 🚀
