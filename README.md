# 🚑 Sofia Emergency Response System

Real-time Emergency Response System (MVP) for Sofia, Bulgaria.

## 🎯 Features

- **Real-time GPS tracking** of ambulances
- **Interactive map dashboard** for dispatchers
- **Hospital bed management** system
- **Emergency case creation** and assignment
- **Role-based access control** (Dispatcher, Ambulance, Hospital)

## 🛠️ Tech Stack

- **Frontend**: React.js + Vite + Tailwind CSS
- **Maps**: Leaflet.js + OpenStreetMap
- **Backend/Database**: Firebase
  - Authentication
  - Firestore (static data)
  - Realtime Database (GPS tracking)

## 📦 Installation

1. **Clone or navigate to the project:**
   ```bash
   cd "C:\Users\user\Desktop\Emergency Sofia System"
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up Firebase:**
   - Create a new Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
   - Enable Authentication (Email/Password)
   - Create a Firestore database
   - Create a Realtime Database
   - Copy your Firebase config

4. **Configure environment variables:**
   - Copy `.env.example` to `.env`
   - Fill in your Firebase credentials

5. **Seed initial data:**
   - Update `scripts/seedData.js` with your Firebase config
   - Run: `npm run seed`

## 🚀 Running the Application

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## 👥 User Roles & Demo Credentials

### Dispatcher (Command Center)
- Email: `dispatcher@sofia.bg`
- Password: `dispatcher123`
- Features: View all ambulances, create cases, assign units

### Ambulance (Mobile View)
- Email: `ambulance1@sofia.bg`
- Password: `ambulance123`
- Features: GPS tracking, receive case assignments

### Hospital (Dashboard)
- Email: `pirogov@sofia.bg`
- Password: `hospital123`
- Features: Update bed availability (ICU, Surgery, Standard)

## 📊 Data Structure

### Firestore Collections

**users/{userId}**
```json
{
  "email": "user@example.com",
  "role": "dispatcher|ambulance|hospital",
  "name": "User Name",
  "hospitalId": "optional-hospital-id"
}
```

**hospitals/{hospitalId}**
```json
{
  "name": "Hospital Name",
  "lat": 42.690,
  "lng": 23.306,
  "beds": {
    "icu": 15,
    "surgery": 25,
    "standard": 50
  }
}
```

**cases/{caseId}**
```json
{
  "type": "Emergency Type",
  "severity": "low|medium|high|critical",
  "lat": 42.123,
  "lng": 23.123,
  "assignedAmbulanceId": "ambulance-id",
  "status": "pending|active|closed",
  "timestamp": "Firebase Timestamp",
  "notes": "Additional notes"
}
```

### Realtime Database

**locations/{ambulanceId}**
```json
{
  "lat": 42.123,
  "lng": 23.123,
  "timestamp": 1234567890,
  "isAvailable": true
}
```

## 🏥 Sofia Hospitals (Seeded Data)

1. **УМБАЛСМ "Н. И. Пирогов"** - 42.690, 23.306
2. **ВМА** (Military Academy) - 42.686, 23.306
3. **УМБАЛ "Александровска"** - 42.686, 23.308
4. **МБАЛ "Света Анна"** - 42.663, 23.373

## 📱 Modules

### 1. Dispatcher Dashboard (`/dispatch`)
- Full-screen interactive map
- Real-time ambulance tracking
- Hospital markers with bed availability
- Click-to-create emergency cases
- Case assignment to ambulances

### 2. Ambulance View (`/ambulance`)
- Mobile-optimized interface
- Automatic GPS tracking
- Receive and view assigned cases
- Google Maps integration for navigation
- Status indicator (Free/Busy)

### 3. Hospital Dashboard (`/hospital`)
- Bed capacity management
- Real-time updates
- Three bed types: ICU, Surgery, Standard
- Simple increment/decrement controls

## 🔒 Security Rules

Remember to set up proper Firebase Security Rules:

**Firestore:**
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth.uid == userId;
    }
    match /hospitals/{hospitalId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'hospital';
    }
    match /cases/{caseId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'dispatcher';
    }
  }
}
```

**Realtime Database:**
```json
{
  "rules": {
    "locations": {
      "$uid": {
        ".read": true,
        ".write": "$uid === auth.uid"
      }
    }
  }
}
```

## 🎨 Customization

- Modify hospital data in `scripts/seedData.js`
- Adjust map center in `src/pages/DispatcherDashboard.jsx` (SOFIA_CENTER constant)
- Customize colors in `tailwind.config.js`

## 📝 Development Roadmap

- [x] Authentication system
- [x] Role-based routing
- [x] Hospital dashboard
- [x] Ambulance GPS tracking
- [x] Dispatcher map interface
- [ ] Case status updates
- [ ] Notification system
- [ ] Historical data and analytics
- [ ] Mobile app (React Native)

## 🤝 Contributing

This is an MVP project. Contributions are welcome!

## 📄 License

MIT License

---

Built with ❤️ for Sofia Emergency Services
