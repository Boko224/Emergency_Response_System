import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { ref, set, onDisconnect } from 'firebase/database';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { rtdb, db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { Navigation, MapPin, AlertCircle, LogOut, Heart } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Custom icons
const ambulanceIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgdmlld0JveD0iMCAwIDQwIDQwIj48Y2lyY2xlIGN4PSIyMCIgY3k9IjIwIiByPSIyMCIgZmlsbD0iIzEwQjk4MSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSIgZmlsbD0id2hpdGUiPuKalDwvdGV4dD48L3N2Zz4=',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});

const caseIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgdmlld0JveD0iMCAwIDQwIDQwIj48Y2lyY2xlIGN4PSIyMCIgY3k9IjIwIiByPSIyMCIgZmlsbD0iI0ZCQkYyNCIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSIgZmlsbD0id2hpdGUiPvCYrMK86I+FPC90ZXh0Pjwvc3ZnPg==',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});

const hospitalIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgdmlld0JveD0iMCAwIDQwIDQwIj48cmVjdCB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHJ4PSI2IiBmaWxsPSIjM0I4MkY2Ii8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtc2l6ZT0iMjQiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIiBmaWxsPSJ3aGl0ZSI+4p2MPC90ZXh0Pjwvc3ZnPg==',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});
export default function AmbulanceView() {
  const { currentUser, userProfile, logout } = useAuth();
  const [status, setStatus] = useState('free');
  const [currentCase, setCurrentCase] = useState(null);
  const [location, setLocation] = useState(null);
  const [gpsError, setGpsError] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [allCases, setAllCases] = useState([]);
  const watchIdRef = useRef(null);

  // GPS Tracking
  useEffect(() => {
    if (!currentUser) return;

    const locationRef = ref(rtdb, `locations/${currentUser.uid}`);

    // Set up disconnect handler
    onDisconnect(locationRef).set({
      lat: null,
      lng: null,
      timestamp: Date.now(),
      isAvailable: false
    });

    if (navigator.geolocation) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          const newLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            timestamp: Date.now(),
            isAvailable: status === 'free'
          };

          setLocation(newLocation);
          setGpsError(null);

          // Update Realtime Database
          set(locationRef, newLocation).catch((error) => {
            console.error('Error updating location:', error);
          });
        },
        (error) => {
          setGpsError(error.message);
          console.error('GPS Error:', error);
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0
        }
      );
    } else {
      setGpsError('Geolocation не е поддържана от този браузър');
    }

    return () => {
      if (watchIdRef.current) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [currentUser, status]);

  // Listen for assigned cases
  useEffect(() => {
    if (!currentUser) return;

    const casesQuery = query(
      collection(db, 'cases'),
      where('status', 'in', ['pending', 'active'])
    );

    const unsubscribe = onSnapshot(casesQuery, (snapshot) => {
      const allCasesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setAllCases(allCasesData);

      let assignedCase = null;
      
      allCasesData.forEach(caseData => {
        if (caseData.assignedAmbulanceId === currentUser.uid || 
            (caseData.assignedAmbulanceId === null && caseData.status === 'pending')) {
          if (!assignedCase) {
            assignedCase = caseData;
          }
        }
      });

      if (assignedCase) {
        setCurrentCase(assignedCase);
        setStatus('busy');
      } else {
        setCurrentCase(null);
        setStatus('free');
      }
    });

    return () => unsubscribe();
  }, [currentUser]);

  // Listen to hospitals
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'hospitals'), (snapshot) => {
      const hospitalData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setHospitals(hospitalData);
    });

    return () => unsubscribe();
  }, []);

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return 'text-red-600';
      case 'high': return 'text-orange-600';
      case 'medium': return 'text-yellow-600';
      default: return 'text-green-600';
    }
  };

  const getSeverityBg = (severity) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 border-red-400';
      case 'high': return 'bg-orange-100 border-orange-400';
      case 'medium': return 'bg-yellow-100 border-yellow-400';
      default: return 'bg-green-100 border-green-400';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 flex flex-col">
      {/* Header */}
      <header className="bg-gradient-to-r from-green-600 to-green-700 text-white shadow-2xl z-10 border-b-4 border-green-800">
        <div className="px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-white bg-opacity-20 p-3 rounded-2xl">
              <Navigation size={28} />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold">Линейка</h1>
              <p className="text-sm text-green-100">{userProfile?.name || 'Водител'}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 px-6 py-3 bg-white text-green-600 rounded-xl hover:bg-green-50 transition font-bold shadow-lg"
          >
            <LogOut size={20} />
            Изход
          </button>
        </div>
      </header>

      {/* Main content with map and sidebar */}
      <div className="flex-1 flex overflow-hidden">
        {/* Map */}
        <div className="flex-1 relative">
          {location && (
            <MapContainer
              center={[location.lat, location.lng]}
              zoom={15}
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              
              {/* Ambulance marker (current position) */}
              <Marker position={[location.lat, location.lng]} icon={ambulanceIcon}>
                <Popup>
                  <div className="text-sm">
                    <div className="flex items-center gap-2 mb-2 pb-2 border-b">
                      <Navigation size={16} className="text-green-600" />
                      <p className="font-bold">Твоята позиция</p>
                    </div>
                    <p className="text-gray-600">{location.lat.toFixed(6)}, {location.lng.toFixed(6)}</p>
                  </div>
                </Popup>
              </Marker>

              {/* Case markers - all active and pending */}
              {allCases.map(emergencyCase => (
                <Marker 
                  key={emergencyCase.id}
                  position={[emergencyCase.lat, emergencyCase.lng]} 
                  icon={caseIcon}
                >
                  <Popup>
                    <div className="text-sm">
                      <p className="font-bold text-red-600 mb-2">{emergencyCase.type}</p>
                      <p><span className="font-semibold">Спешност:</span> {emergencyCase.severity}</p>
                      <p><span className="font-semibold">Статус:</span> {emergencyCase.status}</p>
                      {emergencyCase.assignedAmbulanceId === currentUser.uid && (
                        <p className="text-green-600 font-bold mt-2">✓ За теб</p>
                      )}
                    </div>
                  </Popup>
                </Marker>
              ))}

              {/* Hospital markers */}
              {hospitals.map(hospital => (
                <Marker 
                  key={hospital.id}
                  position={[hospital.lat, hospital.lng]} 
                  icon={hospitalIcon}
                >
                  <Popup>
                    <div className="text-sm">
                      <div className="flex items-center gap-2 mb-2 pb-2 border-b">
                        <Heart size={16} className="text-blue-600" />
                        <p className="font-bold">{hospital.name}</p>
                      </div>
                      <p className="text-xs font-semibold text-gray-600 mb-2">Легла:</p>
                      <p><span className="font-semibold text-red-600">ICU:</span> {hospital.beds?.icu || 0}</p>
                      <p><span className="font-semibold text-yellow-600">Хирургия:</span> {hospital.beds?.surgery || 0}</p>
                      <p><span className="font-semibold text-blue-600">Стандарт:</span> {hospital.beds?.standard || 0}</p>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          )}

          {!location && (
            <div className="h-full w-full bg-gradient-to-br from-green-100 to-blue-100 flex items-center justify-center">
              <div className="text-center">
                <div className="bg-white rounded-3xl p-8 shadow-2xl">
                  <MapPin className="text-green-600 mx-auto mb-4" size={48} />
                  <p className="text-gray-600 font-semibold">Изчакване на GPS...</p>
                  {gpsError && <p className="text-red-600 text-sm mt-2">{gpsError}</p>}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar with status and case info */}
        <div className="w-96 bg-white shadow-2xl border-l-4 border-green-600 overflow-y-auto">
          {/* Status */}
          <div className="p-6 bg-gradient-to-br from-green-50 to-blue-50 border-b-4 border-green-200">
            <div className={`rounded-3xl p-6 text-center shadow-lg ${
              status === 'free' 
                ? 'bg-gradient-to-br from-green-500 to-green-600 text-white' 
                : 'bg-gradient-to-br from-red-500 to-red-600 text-white'
            }`}>
              <div className="text-6xl mb-3">
                {status === 'free' ? '✓' : '!'}
              </div>
              <div className="text-3xl font-extrabold mb-2">
                {status === 'free' ? 'СВОБОДЕН' : 'ЗАЕТ'}
              </div>
              <p className="text-sm opacity-90">
                {status === 'free' ? 'Готов за нов случай' : 'В активна мисия'}
              </p>
            </div>
          </div>

          {/* GPS Status */}
          <div className="p-6 border-b-4 border-gray-200">
            <div className="flex items-center gap-3 mb-4">
              <MapPin className={`${location ? 'text-green-600' : 'text-red-600'}`} size={24} />
              <h2 className="font-bold text-lg text-gray-900">GPS Статус</h2>
              <span className={`w-3 h-3 rounded-full ml-auto ${
                location ? 'bg-green-500' : 'bg-red-500'
              } animate-pulse`}></span>
            </div>
            {location ? (
              <div className="bg-green-50 rounded-2xl p-4 border-2 border-green-200">
                <div className="text-sm space-y-2">
                  <p><span className="font-semibold text-gray-700">Ширина:</span> <span className="text-green-600 font-mono">{location.lat.toFixed(6)}</span></p>
                  <p><span className="font-semibold text-gray-700">Дължина:</span> <span className="text-green-600 font-mono">{location.lng.toFixed(6)}</span></p>
                  <p className="text-xs text-gray-500 mt-2">
                    ⏰ {new Date(location.timestamp).toLocaleTimeString('bg-BG')}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-red-600 bg-red-50 p-3 rounded-xl font-semibold">{gpsError || 'Изчакване на GPS...'}</p>
            )}
          </div>

          {/* Current Case */}
          {currentCase && (
            <div className="p-6">
              <div className="bg-gradient-to-br from-red-600 to-red-700 rounded-3xl p-6 text-white shadow-2xl border-4 border-red-800">
                <div className="flex items-center gap-3 mb-4">
                  <AlertCircle size={28} className="animate-pulse" />
                  <h2 className="text-2xl font-extrabold">АКТИВЕН СЛУЧАЙ</h2>
                </div>
                
                <div className="space-y-3 text-sm bg-white bg-opacity-10 rounded-2xl p-4">
                  <div className="border-b border-white border-opacity-20 pb-2">
                    <p className="text-red-100 font-semibold">Тип инцидент:</p>
                    <p className="font-bold text-lg">{currentCase.type}</p>
                  </div>
                  
                  <div className="border-b border-white border-opacity-20 pb-2">
                    <p className="text-red-100 font-semibold">Спешност:</p>
                    <p className={`font-extrabold text-lg ${getSeverityColor(currentCase.severity)}`}>
                      {currentCase.severity.toUpperCase()}
                    </p>
                  </div>
                  
                  <div className="border-b border-white border-opacity-20 pb-2">
                    <p className="text-red-100 font-semibold">Локация:</p>
                    <p className="font-mono text-xs bg-black bg-opacity-20 p-2 rounded">
                      {currentCase.lat.toFixed(6)}, {currentCase.lng.toFixed(6)}
                    </p>
                  </div>
                  
                  {currentCase.notes && (
                    <div>
                      <p className="text-red-100 font-semibold">Бележки:</p>
                      <p className="text-xs bg-black bg-opacity-20 p-2 rounded">{currentCase.notes}</p>
                    </div>
                  )}
                </div>
                  
                <div className="mt-4">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${currentCase.lat},${currentCase.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full bg-blue-600 text-white text-center py-3 rounded-2xl font-bold hover:bg-blue-700 transition text-sm shadow-lg"
                  >
                    📍 Google Maps
                  </a>
                </div>
              </div>
            </div>
          )}

          {!currentCase && status === 'free' && (
            <div className="p-6">
              <div className="bg-gradient-to-br from-gray-100 to-gray-50 rounded-3xl p-8 text-center border-2 border-dashed border-gray-300">
                <MapPin className="text-gray-400 mx-auto mb-4" size={48} />
                <p className="text-lg font-bold text-gray-700 mb-2">
                  Няма активни случаи
                </p>
                <p className="text-sm text-gray-500">
                  Изчакване на следващо повикване...
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
