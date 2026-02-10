/**
 * Quick script to seed only hospitals
 * Run with: node scripts/seedHospitals.js
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAODDMihoHN46tCgbJfWGKi_29ny_aljs0",
  authDomain: "emergency-response-syste-55715.firebaseapp.com",
  projectId: "emergency-response-syste-55715",
  storageBucket: "emergency-response-syste-55715.firebasestorage.app",
  messagingSenderId: "274361952818",
  appId: "1:274361952818:web:fe41aee95592eae9cb6a2b",
  databaseURL: "https://emergency-response-syste-55715-default-rtdb.europe-west1.firebasedatabase.app"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const hospitals = [
  {
    id: 'pirogov',
    name: 'УМБАЛСМ "Н. И. Пирогов"',
    lat: 42.690,
    lng: 23.306,
    beds: { icu: 15, surgery: 25, standard: 50 }
  },
  {
    id: 'vma',
    name: 'ВМА (Военномедицинска академия)',
    lat: 42.686,
    lng: 23.306,
    beds: { icu: 10, surgery: 20, standard: 40 }
  },
  {
    id: 'alexandrovska',
    name: 'УМБАЛ "Александровска"',
    lat: 42.686,
    lng: 23.308,
    beds: { icu: 12, surgery: 18, standard: 45 }
  },
  {
    id: 'sveta-anna',
    name: 'МБАЛ "Света Анна" - София',
    lat: 42.663,
    lng: 23.373,
    beds: { icu: 8, surgery: 15, standard: 30 }
  }
];

async function seedHospitals() {
  console.log('🏥 Creating hospitals in Firestore...\n');
  
  for (const hospital of hospitals) {
    try {
      await setDoc(doc(db, 'hospitals', hospital.id), {
        name: hospital.name,
        lat: hospital.lat,
        lng: hospital.lng,
        beds: hospital.beds
      });
      console.log(`✅ Created: ${hospital.name}`);
    } catch (error) {
      console.error(`❌ Error creating ${hospital.name}:`, error);
    }
  }
  
  console.log('\n✅ Done! Hospitals created successfully.');
  process.exit(0);
}

seedHospitals().catch(error => {
  console.error('Error:', error);
  process.exit(1);
});
