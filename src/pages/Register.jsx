import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, collection, getDocs } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { Truck, Shield, Hospital, Mail, Lock, AlertCircle, User } from 'lucide-react';

export default function Register() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    name: '',
    role: 'ambulance',
    hospitalId: ''
  });
  const [hospitals, setHospitals] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Load hospitals if role is hospital
  React.useEffect(() => {
    if (formData.role === 'hospital') {
      loadHospitals();
    }
  }, [formData.role]);

  async function loadHospitals() {
    try {
      const snapshot = await getDocs(collection(db, 'hospitals'));
      const hospitalList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setHospitals(hospitalList);
    } catch (err) {
      console.error('Error loading hospitals:', err);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      setError('Паролите не съвпадат');
      return;
    }

    if (formData.password.length < 6) {
      setError('Паролата трябва да е поне 6 символа');
      return;
    }

    if (formData.role === 'hospital' && !formData.hospitalId) {
      setError('Моля изберете болница');
      return;
    }

    try {
      setError('');
      setLoading(true);

      // Create authentication account
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        formData.email,
        formData.password
      );

      // Create user profile in Firestore
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        email: formData.email,
        name: formData.name,
        role: formData.role,
        hospitalId: formData.role === 'hospital' ? formData.hospitalId : null
      });

      // Redirect based on role
      const roleRoutes = {
        dispatcher: '/dispatch',
        ambulance: '/ambulance',
        hospital: '/hospital'
      };

      navigate(roleRoutes[formData.role]);
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        setError('Този имейл вече е регистриран');
      } else {
        setError('Грешка при регистрация: ' + err.message);
      }
      console.error('Registration error:', err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center gap-3 mb-4">
            <div className="bg-blue-100 p-3 rounded-2xl text-blue-600">
              <Truck size={24} />
            </div>
            <div className="bg-yellow-100 p-3 rounded-2xl text-yellow-600">
              <Shield size={24} />
            </div>
            <div className="bg-green-100 p-3 rounded-2xl text-green-600">
              <Hospital size={24} />
            </div>
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 mb-2">
            Регистрация
          </h1>
          <p className="text-gray-600">Присъедини се към системата за спешна помощ</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-xl p-8 border border-gray-100 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex gap-3">
              <AlertCircle className="text-red-600 flex-shrink-0" size={20} />
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Role Selection */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Избери своята роля
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { value: 'ambulance', label: 'Линейка', icon: Truck, color: 'blue' },
                  { value: 'dispatcher', label: 'Диспечер', icon: Shield, color: 'yellow' },
                  { value: 'hospital', label: 'Болница', icon: Hospital, color: 'green' }
                ].map(role => (
                  <button
                    key={role.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, role: role.value })}
                    className={`p-4 rounded-2xl border-2 transition ${
                      formData.role === role.value
                        ? `border-${role.color}-500 bg-${role.color}-50`
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    {React.createElement(role.icon, {
                      className: `${
                        formData.role === role.value
                          ? `text-${role.color}-600`
                          : 'text-gray-400'
                      } mx-auto mb-2`,
                      size: 24
                    })}
                    <div className={`text-xs font-semibold ${
                      formData.role === role.value ? `text-${role.color}-600` : 'text-gray-600'
                    }`}>
                      {role.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Hospital Selector */}
            {formData.role === 'hospital' && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Болница
                </label>
                <select
                  value={formData.hospitalId}
                  onChange={(e) => setFormData({ ...formData, hospitalId: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
                  required={formData.role === 'hospital'}
                >
                  <option value="">Изберете болница...</option>
                  {hospitals.map(hospital => (
                    <option key={hospital.id} value={hospital.id}>
                      {hospital.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Name */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Име
              </label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                  placeholder="Вашето име"
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Имейл адрес
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                  placeholder="example@emergency.bg"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Парола
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                  placeholder="Минимум 6 символа"
                  required
                />
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Потвърди парола
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                  placeholder="Повтори паролата"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed mt-6"
            >
              {loading ? 'Регистрирам се...' : 'Регистрирай се'}
            </button>
          </form>

          <div className="pt-6 border-t border-gray-200">
            <p className="text-center text-gray-600 text-sm">
              Вече имаш акаунт?{' '}
              <Link to="/login" className="text-blue-600 hover:text-blue-700 font-semibold">
                Влез тук
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
