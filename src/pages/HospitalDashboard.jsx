import React, { useState, useEffect } from 'react';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { Activity, Heart, Activity as Surgery, Bed, MapPin, LogOut } from 'lucide-react';

export default function HospitalDashboard() {
  const { userProfile, logout } = useAuth();
  const [hospitalData, setHospitalData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userProfile?.hospitalId) {
      setLoading(false);
      return;
    }

    // Real-time listener for hospital data
    const unsubscribe = onSnapshot(
      doc(db, 'hospitals', userProfile.hospitalId),
      (doc) => {
        if (doc.exists()) {
          setHospitalData({ id: doc.id, ...doc.data() });
        }
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching hospital data:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [userProfile]);

  const updateBedCount = async (bedType, delta) => {
    if (!hospitalData) return;

    const currentCount = hospitalData.beds[bedType] || 0;
    const newCount = Math.max(0, currentCount + delta);

    try {
      await updateDoc(doc(db, 'hospitals', hospitalData.id), {
        [`beds.${bedType}`]: newCount
      });
    } catch (error) {
      console.error('Error updating bed count:', error);
      alert('Грешка при актуализиране на леглата');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-xl">Зареждане...</div>
      </div>
    );
  }

  if (!hospitalData) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-xl text-red-600">Няма данни за болница</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-lg border-b-4 border-green-600">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-green-100 p-3 rounded-2xl">
              <Activity size={32} className="text-green-600" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-gray-900">
                {hospitalData.name}
              </h1>
              <p className="text-sm text-gray-600">Управление на болничните легла</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition font-semibold"
          >
            <LogOut size={20} />
            Изход
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Bed Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* ICU Beds */}
          <BedCounter
            title="ICU Легла"
            icon={Heart}
            count={hospitalData.beds?.icu || 0}
            color="red"
            onIncrement={() => updateBedCount('icu', 1)}
            onDecrement={() => updateBedCount('icu', -1)}
          />

          {/* Surgery Beds */}
          <BedCounter
            title="Хирургия"
            icon={Surgery}
            count={hospitalData.beds?.surgery || 0}
            color="yellow"
            onIncrement={() => updateBedCount('surgery', 1)}
            onDecrement={() => updateBedCount('surgery', -1)}
          />

          {/* Standard Beds */}
          <BedCounter
            title="Стандартни Легла"
            icon={Bed}
            count={hospitalData.beds?.standard || 0}
            color="blue"
            onIncrement={() => updateBedCount('standard', 1)}
            onDecrement={() => updateBedCount('standard', -1)}
          />
        </div>

        {/* Hospital Info Card */}
        <div className="bg-white rounded-3xl shadow-xl p-8 border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-blue-100 p-3 rounded-2xl">
              <MapPin size={24} className="text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Локация</h2>
          </div>
          <div className="grid grid-cols-2 gap-8">
            <div className="bg-blue-50 rounded-2xl p-6 border border-blue-200">
              <p className="text-sm font-semibold text-gray-600 mb-2">Географска ширина</p>
              <p className="text-2xl font-bold text-blue-600">{hospitalData.lat}</p>
            </div>
            <div className="bg-blue-50 rounded-2xl p-6 border border-blue-200">
              <p className="text-sm font-semibold text-gray-600 mb-2">Географска дължина</p>
              <p className="text-2xl font-bold text-blue-600">{hospitalData.lng}</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function BedCounter({ title, icon: IconComponent, count, color, onIncrement, onDecrement }) {
  const colorClasses = {
    red: { bg: 'from-red-500 to-red-600', light: 'text-red-600', icon: 'text-red-100' },
    yellow: { bg: 'from-yellow-500 to-yellow-600', light: 'text-yellow-600', icon: 'text-yellow-100' },
    blue: { bg: 'from-blue-500 to-blue-600', light: 'text-blue-600', icon: 'text-blue-100' }
  };

  const style = colorClasses[color];

  return (
    <div className={`bg-gradient-to-br ${style.bg} rounded-3xl shadow-xl p-8 text-white border border-opacity-20 border-white`}>
      <div className={`bg-white bg-opacity-20 p-4 rounded-2xl w-fit mb-4`}>
        <IconComponent size={28} />
      </div>
      <h3 className="text-lg font-semibold mb-2 opacity-90">{title}</h3>
      <div className="text-6xl font-extrabold mb-6">{count}</div>
      <div className="flex gap-3">
        <button
          onClick={onDecrement}
          className="flex-1 bg-white bg-opacity-25 hover:bg-opacity-35 rounded-2xl py-3 text-2xl font-bold transition duration-200 active:scale-95"
        >
          −
        </button>
        <button
          onClick={onIncrement}
          className="flex-1 bg-white bg-opacity-25 hover:bg-opacity-35 rounded-2xl py-3 text-2xl font-bold transition duration-200 active:scale-95"
        >
          +
        </button>
      </div>
    </div>
  );
}
