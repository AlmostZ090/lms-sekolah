import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb'; // Sesuaikan dengan path lib kamu
import User from '@/models/User';
import Class from '@/models/Class';
import Material from '@/models/Material';
import Assignment from '@/models/Assignment';

export async function GET() {
  try {
    await connectDB();

    // Mengambil jumlah data secara paralel
    const [totalGuru, totalMurid, totalKelas, totalMateri, totalTugas] = await Promise.all([
      User.countDocuments({ role: 'GURU' }),
      User.countDocuments({ role: 'MURID' }),
      Class.countDocuments(),
      Material.countDocuments(),
      Assignment.countDocuments(),
    ]);

    return NextResponse.json({
      success: true,
      data: { totalGuru, totalMurid, totalKelas, totalMateri, totalTugas },
    });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Server Error' }, { status: 500 });
  }
}