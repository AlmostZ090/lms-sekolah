// app/api/guru/stats/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Class from '@/models/Class';
import Schedule from '@/models/Schedule';
import Material from '@/models/Material';
import Assessment from '@/models/Assessment';
import Submission from '@/models/Submission';
import User from '@/models/User'; // <-- IMPORT USER MODEL
import { getUserIdFromToken } from '@/lib/auth';

export async function GET() {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    // Ambil data guru (untuk mendapatkan subjects)
    const teacher = await User.findById(userId).select('subjects');

    const schedules = await Schedule.find({ teacher: userId }).distinct('class');
    const totalKelasDiajar = schedules.length;

    const isHomeroom = await Class.findOne({ homeroomTeacher: userId });

    const [totalMateri, totalTugas, totalUjian, totalSubmission] = await Promise.all([
      Material.countDocuments({ teacher: userId }),
      Assessment.countDocuments({ teacher: userId, type: 'TUGAS' }),
      Assessment.countDocuments({ teacher: userId, type: 'UJIAN' }),
      Submission.countDocuments({
        assessment: { $in: await Assessment.find({ teacher: userId }).distinct('_id') },
      }),
    ]);

    // Submission belum dinilai
    const totalUngraded = await Submission.countDocuments({
      assessment: { $in: await Assessment.find({ teacher: userId }).distinct('_id') },
      grade: null,
    });

    // Jadwal hari ini
    const hariIndo = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const today = hariIndo[new Date().getDay()];
    const jadwalHariIni = await Schedule.find({ teacher: userId, day: today })
      .populate('class', 'name grade major students')
      .sort({ startTime: 1 });

    return NextResponse.json({
      success: true,
      data: {
        subjects: teacher?.subjects || [], // <-- KIRIM DATA SUBJECTS KE FRONTEND
        totalKelasDiajar,
        isHomeroom: !!isHomeroom,
        homeroomClassName: isHomeroom?.name || null,
        totalMateri,
        totalTugas,
        totalUjian,
        totalSubmission,
        totalUngraded,
        jadwalHariIni,
        today,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}