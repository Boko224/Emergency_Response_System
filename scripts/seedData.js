/**
 * Data Seeding Script for Sofia Emergency System
 * 
 * This script seeds initial data for:
 * - Hospitals in Sofia with bed capacity
 * - Demo user accounts (dispatcher, ambulance, hospital)
 * 
 * Run with: npm run seed
 */

import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc, collection } from 'firebase/firestore';

// Firebase configuration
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
const auth = getAuth(app);
const db = getFirestore(app);

// Sofia hospitals data
const hospitals = [
  {
    id: 'pirogov',
    name: 'УМБАЛСМ "Н. И. Пирогов"',
    lat: 42.690,
    lng: 23.306,
    beds: {
      icu: 15,
      surgery: 25,
      standard: 50
    }
  },
  {
    id: 'vma',
    name: 'ВМА (Военномедицинска академия)',
    lat: 42.686,
    lng: 23.306,
    beds: {
      icu: 10,
      surgery: 20,
      standard: 40
    }
  },
  {
    id: 'alexandrovska',
    name: 'УМБАЛ "Александровска"',
    lat: 42.686,
    lng: 23.308,
    beds: {
      icu: 12,
      surgery: 18,
      standard: 45
    }
  },
  {
    id: 'sveta-anna',
    name: 'МБАЛ "Света Анна" - София',
    lat: 42.663,
    lng: 23.373,
    beds: {
      icu: 8,
      surgery: 15,
      standard: 30
    }
  }
];

// Demo users
const users = [
  {
    email: 'dispatcher@sofia.bg',
    password: 'dispatcher123',
    role: 'dispatcher',
    name: 'Диспечер София',
    hospitalId: null
  },
  {
    email: 'ambulance1@sofia.bg',
    password: 'ambulance123',
    role: 'ambulance',
    name: 'Линейка 01',
    hospitalId: null
  },
  {
    email: 'ambulance2@sofia.bg',
    password: 'ambulance123',
    role: 'ambulance',
    name: 'Линейка 02',
    hospitalId: null
  },
  {
    email: 'pirogov@sofia.bg',
    password: 'hospital123',
    role: 'hospital',
    name: 'Администратор Пирогов',
    hospitalId: 'pirogov'
  },
  {
    email: 'vma@sofia.bg',
    password: 'hospital123',
    role: 'hospital',
    name: 'Администратор ВМА',
    hospitalId: 'vma'
  }
];

async function seedHospitals() {
  console.log('🏥 Seeding hospitals...');
  
  for (const hospital of hospitals) {
    try {
      await setDoc(doc(db, 'hospitals', hospital.id), {
        name: hospital.name,
        lat: hospital.lat,
        lng: hospital.lng,
        beds: hospital.beds
      });
      console.log(`✅ Created hospital: ${hospital.name}`);
    } catch (error) {
      console.error(`❌ Error creating hospital ${hospital.name}:`, error);
    }
  }
}

async function seedUsers() {
  console.log('👥 Seeding users...');
  
  for (const user of users) {
    try {
      // Create authentication account
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        user.email,
        user.password
      );
      
      // Create user profile in Firestore
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        email: user.email,
        role: user.role,
        name: user.name,
        hospitalId: user.hospitalId
      });
      
      console.log(`✅ Created user: ${user.email} (${user.role})`);
    } catch (error) {
      if (error.code === 'auth/email-already-in-use') {
        console.log(`⚠️  User already exists: ${user.email}`);
      } else {
        console.error(`❌ Error creating user ${user.email}:`, error);
      }
    }
  }
}

async function main() {
  console.log('🚀 Starting data seeding for Sofia Emergency System...\n');
  
  try {
    await seedHospitals();
    console.log('');
    await seedUsers();
    
    console.log('\n✅ Data seeding completed successfully!');
    console.log('\n📝 Demo Credentials:');
    console.log('Dispatcher: dispatcher@sofia.bg / dispatcher123');
    console.log('Ambulance: ambulance1@sofia.bg / ambulance123');
    console.log('Hospital: pirogov@sofia.bg / hospital123');
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error during seeding:', error);
    process.exit(1);
  }
}

main();
