// app/api/wakakur/stats/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import Class from '@/models/Class';
import Schedule from '@/models/Schedule';
import Assessment from '@/models/Assessment';

export async function GET() {
  await connectDB();
  try {
    const [totalGuru, totalSiswa, totalKelas, totalJadwal, totalAssesmen] = await Promise.all([
      User.countDocuments({ role: 'GURU' }),
      User.countDocuments({ role: 'MURID' }),
      Class.countDocuments(),
      Schedule.countDocuments(),
      Assessment.countDocuments(),
    ]);

    return NextResponse.json({
      success: true,
      data: { totalGuru, totalSiswa, totalKelas, totalJadwal, totalAssesmen },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}