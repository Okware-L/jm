// scripts/seed-firestore.ts
// Dev-only: seeds the Firestore EMULATOR through the Admin SDK (bypasses rules).
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

process.env.FIRESTORE_EMULATOR_HOST ??= 'localhost:8080';
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Refusing to seed without the emulator.');

initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID ?? 'community-hub-dev' });
const db = getFirestore();

// Import seeder

async function clearEmulatorData() {
  console.log('🧹 Clearing existing emulator data...');
  for (const collectionRef of await db.listCollections()) {
    await db.recursiveDelete(collectionRef);
  }
  console.log('✅ Emulator data cleared');
}

async function seed() {
  console.log('🌱 Starting seed process for Firestore Emulator...');
  console.log('📍 Emulator running at: http://localhost:4000');
  
  try {
    // Optional: Clear existing data
    const shouldClear = process.argv.includes('--clear');
    if (shouldClear) {
      await clearEmulatorData();
    }
    
    // Dynamic import: the seeder reads the initialised Admin app at load time.
    const { FirestoreSeeder } = await import('../lib/firebase/seed');
    const seeder = new FirestoreSeeder();
    const stats = await seeder.seedAll();
    
    console.log('\n✨ Seed completed successfully!');
    console.log('📊 You can view the data at: http://localhost:4000/firestore');
    console.log('\n📈 Statistics:');
    console.table(stats);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
}

seed();
