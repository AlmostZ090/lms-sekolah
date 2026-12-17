// scripts/seed.ts
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

import User from '../models/User';

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) throw new Error('MONGODB_URI tidak ditemukan');
const uri: string = MONGODB_URI;

async function seed() {
  try {
    await mongoose.connect(uri);
    console.log('✅ Terhubung ke MongoDB');

    await User.deleteMany({});
    console.log('🗑️  Data user lama dihapus');

    const users = [
      {
        username: 'admin',
        email: 'admin@sekolah.com',
        password: await bcrypt.hash('admin123', 10),
        role: 'ADMIN',
      },
      {
        username: 'guru1',
        email: 'guru@sekolah.com',
        password: await bcrypt.hash('guru123', 10),
        role: 'GURU',
        subject: 'Matematika',
      },
      {
        username: 'siswa1',
        email: 'siswa@sekolah.com',
        password: await bcrypt.hash('siswa123', 10),
        role: 'MURID',
      },
      {
        username: 'kepsek',
        email: 'kepsek@sekolah.com',
        password: await bcrypt.hash('kepsek123', 10),
        role: 'KEPSEK',
      },
      {
        username: 'wakakur',
        email: 'wakakur@sekolah.com',
        password: await bcrypt.hash('wakakur123', 10),
        role: 'WAKAKURI',
      },
    ];

    await User.insertMany(users);
    console.log('✅ Data user berhasil di-seed!');
    console.log('📋 Akun yang tersedia:');
    users.forEach((u) => {
      console.log(`   - Username: ${u.username} | Role: ${u.role}`);
    });

    process.exit(0);
  } catch (error) {
    console.error('❌ Gagal seed:', error);
    process.exit(1);
  }
}

seed();