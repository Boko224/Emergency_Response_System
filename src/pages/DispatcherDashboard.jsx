import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import { ref, onValue } from 'firebase/database';
import { collection, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { rtdb, db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { LogOut, Plus, AlertCircle, Navigation, Hospital as HospitalIcon } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Custom marker icons
const ambulanceIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMCIgaGVpZ2h0PSIzMCIgdmlld0JveD0iMCAwIDMwIDMwIj48Y2lyY2xlIGN4PSIxNSIgY3k9IjE1IiByPSIxNSIgZmlsbD0iI0RDMjYyNiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjE4IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSIgZmlsbD0id2hpdGUiPuKalDwvdGV4dD48L3N2Zz4=',
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

const hospitalIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzNSIgaGVpZ2h0PSIzNSIgdmlld0JveD0iMCAwIDM1IDM1Ij48cmVjdCB3aWR0aD0iMzUiIGhlaWdodD0iMzUiIHJ4PSI1IiBmaWxsPSIjM0I4MkY2Ii8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtc2l6ZT0iMjIiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIiBmaWxsPSJ3aGl0ZSI+4p2MPC90ZXh0Pjwvc3ZnPg==',
  iconSize: [35, 35],
  iconAnchor: [17, 17],
});

// Sofia center coordinates
const SOFIA_CENTER = [42.6977, 23.3219];

function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click: (e) => {
      onMapClick(e.latlng);
    },
  });
  return null;
}

export default function DispatcherDashboard() {
  const { logout } = useAuth();
  const [ambulances, setAmbulances] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [cases, setCases] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [newCaseLocation, setNewCaseLocation] = useState(null);
  const [formData, setFormData] = useState({
    type: '',
    severity: 'medium',
    notes: '',
    assignedAmbulanceId: ''
  });

  // Listen to ambulance locations (Realtime Database)
  useEffect(() => {
    const locationsRef = ref(rtdb, 'locations');
    
    const unsubscribe = onValue(locationsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const ambulanceArray = Object.entries(data).map(([id, location]) => ({
          id,
          ...location
        })).filter(amb => amb.lat && amb.lng);
        setAmbulances(ambulanceArray);
      } else {
        setAmbulances([]);
      }
    });

    return () => unsubscribe();
  }, []);

  // Listen to hospitals (Firestore)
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

  // Listen to cases (Firestore)
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'cases'), (snapshot) => {
      const casesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setCases(casesData);
    });

    return () => unsubscribe();
  }, []);

  const handleMapClick = (latlng) => {
    setNewCaseLocation(latlng);
    setShowModal(true);
  };

  const handleSubmitCase = async (e) => {
    e.preventDefault();
    
    if (!newCaseLocation) return;

    try {
      await addDoc(collection(db, 'cases'), {
        type: formData.type,
        severity: formData.severity,
        notes: formData.notes,
        lat: newCaseLocation.lat,
        lng: newCaseLocation.lng,
        assignedAmbulanceId: formData.assignedAmbulanceId || null,
        status: 'pending',
        timestamp: serverTimestamp()
      });

      // Reset form
      setShowModal(false);
      setNewCaseLocation(null);
      setFormData({
        type: '',
        severity: 'medium',
        notes: '',
        assignedAmbulanceId: ''
      });
      
      alert('Случаят е създаден успешно!');
    } catch (error) {
      console.error('Error creating case:', error);
      alert('Грешка при създаване на случай');
    }
  };

  const availableAmbulances = ambulances.filter(amb => amb.isAvailable);

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-blue-50 to-red-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-red-600 to-red-700 text-white shadow-2xl z-10 border-b-4 border-red-800">
        <div className="px-6 py-4 flex justify-between items-center">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="bg-white bg-opacity-20 p-2 rounded-xl">
                <AlertCircle size={28} />
              </div>
              <h1 className="text-3xl font-extrabold">Диспечерски Център София</h1>
            </div>
            <div className="flex gap-6 text-sm text-red-100">
              <span>🚑 Линейки: <span className="font-bold">{ambulances.length}</span> ({availableAmbulances.length} свободни)</span>
              <span>🏥 Болници: <span className="font-bold">{hospitals.length}</span></span>
              <span>📍 Активни случаи: <span className="font-bold">{cases.filter(c => c.status !== 'closed').length}</span></span>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 px-6 py-3 bg-white text-red-600 rounded-xl hover:bg-red-50 transition font-bold shadow-lg"
          >
            <LogOut size={20} />
            Изход
          </button>
        </div>
      </header>

      {/* Map */}
      <div className="flex-1 relative">
        <MapContainer
          center={SOFIA_CENTER}
          zoom={13}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          <MapClickHandler onMapClick={handleMapClick} />

          {/* Ambulance markers */}
          {ambulances.map((ambulance) => (
            <Marker
              key={ambulance.id}
              position={[ambulance.lat, ambulance.lng]}
              icon={ambulanceIcon}
            >
              <Popup>
                <div className="text-sm">
                  <div className="flex items-center gap-2 mb-2 pb-2 border-b">
                    <Navigation size={16} className="text-red-600" />
                    <p className="font-bold">Линейка</p>
                  </div>
                  <p>Статус: {ambulance.isAvailable ? <span className="text-green-600 font-semibold">✓ Свободна</span> : <span className="text-red-600 font-semibold">✗ Заета</span>}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(ambulance.timestamp).toLocaleTimeString('bg-BG')}
                  </p>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Hospital markers */}
          {hospitals.map((hospital) => (
            <Marker
              key={hospital.id}
              position={[hospital.lat, hospital.lng]}
              icon={hospitalIcon}
            >
              <Popup>
                <div className="text-sm">
                  <div className="flex items-center gap-2 mb-2 pb-2 border-b">
                    <HospitalIcon size={16} className="text-blue-600" />
                    <p className="font-bold">{hospital.name}</p>
                  </div>
                  <p><span className="font-semibold text-red-600">ICU:</span> {hospital.beds?.icu || 0}</p>
                  <p><span className="font-semibold text-yellow-600">Хирургия:</span> {hospital.beds?.surgery || 0}</p>
                  <p><span className="font-semibold text-blue-600">Стандарт:</span> {hospital.beds?.standard || 0}</p>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Case markers */}
          {cases.filter(c => c.status !== 'closed').map((emergencyCase) => (
            <Marker
              key={emergencyCase.id}
              position={[emergencyCase.lat, emergencyCase.lng]}
            >
              <Popup>
                <div className="text-sm">
                  <p className="font-bold text-red-600 mb-2">{emergencyCase.type}</p>
                  <p><span className="font-semibold">Спешност:</span> {emergencyCase.severity}</p>
                  <p><span className="font-semibold">Статус:</span> {emergencyCase.status}</p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>

        {/* Instruction overlay */}
        <div className="absolute top-6 left-6 bg-white rounded-2xl shadow-2xl p-5 z-[1000] max-w-xs border-l-4 border-red-600">
          <div className="flex items-center gap-2 mb-2">
            <Plus size={20} className="text-red-600" />
            <p className="font-bold text-gray-900">Инструкции:</p>
          </div>
          <p className="text-sm text-gray-700">
            Кликнете на картата за да създадете нов спешен случай
          </p>
        </div>
      </div>

      {/* Create Case Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[2000] p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md border-t-4 border-red-600 overflow-y-auto max-h-[90vh]">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-red-100 p-3 rounded-2xl">
                <AlertCircle className="text-red-600" size={24} />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Нов случай</h2>
            </div>
            
            <form onSubmit={handleSubmitCase} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Тип инцидент *
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({...formData, type: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none"
                  required
                >
                  <option value="">Изберете тип</option>
                  <option value="Сърдечен инцидент">Сърдечен инцидент</option>
                  <option value="ПТП">ПТП (Пътно-транспортно произшествие)</option>
                  <option value="Инсулт">Инсулт</option>
                  <option value="Травма">Травма</option>
                  <option value="Дихателни проблеми">Дихателни проблеми</option>
                  <option value="Друго">Друго</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Спешност *
                </label>
                <select
                  value={formData.severity}
                  onChange={(e) => setFormData({...formData, severity: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none"
                  required
                >
                  <option value="low">🟢 Ниска</option>
                  <option value="medium">🟡 Средна</option>
                  <option value="high">🟠 Висока</option>
                  <option value="critical">🔴 Критична</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Назначи линейка
                </label>
                <select
                  value={formData.assignedAmbulanceId}
                  onChange={(e) => setFormData({...formData, assignedAmbulanceId: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none"
                >
                  <option value="">Няма (ръчно назначаване)</option>
                  {availableAmbulances.map(amb => (
                    <option key={amb.id} value={amb.id}>
                      Линейка {amb.id.substring(0, 8)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Бележки
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none"
                  rows="3"
                  placeholder="Допълнителна информация..."
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
                <p className="text-sm font-semibold text-gray-700 mb-2">📍 Локация:</p>
                <p className="text-sm text-blue-600 font-mono">
                  {newCaseLocation?.lat.toFixed(6)}, {newCaseLocation?.lng.toFixed(6)}
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setNewCaseLocation(null);
                  }}
                  className="flex-1 px-4 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-semibold transition"
                >
                  Отказ
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 font-bold transition shadow-lg"
                >
                  Създай случай
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
