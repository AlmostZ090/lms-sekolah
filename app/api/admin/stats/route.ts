// app/api/admin/stats/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import Class from '@/models/Class';

export async function GET() {
  await connectDB();
  try {
    const [siswa, guru, admin, kelas] = await Promise.all([
      User.countDocuments({ role: 'MURID' }),
      User.countDocuments({ role: 'GURU' }),
      User.countDocuments({ role: 'ADMIN' }),
      Class.countDocuments(),
    ]);

    return NextResponse.json({
      success: true,
      data: { siswa, guru, admin, kelas },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}