// app/api/murid/stats/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import Assessment from '@/models/Assessment';
import Material from '@/models/Material';
import Submission from '@/models/Submission';
import Schedule from '@/models/Schedule';
import { getUserIdFromToken } from '@/lib/auth';

export async function GET() {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const user = await User.findById(userId);
    if (!user) return NextResponse.json({ success: false, message: 'User tidak ditemukan' }, { status: 404 });

    const classId = user.class;
    if (!classId) {
      return NextResponse.json({
        success: true,
        data: {
          totalMateri: 0,
          totalTugas: 0,
          tugasSelesai: 0,
          rataNilai: 0,
          totalAssessments: 0,
          pendingCount: 0,
          overdueCount: 0,
          jadwalHariIni: [],
          today: '',
          progressPercent: 0,
        },
      });
    }

    const hariIndo = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const today = hariIndo[new Date().getDay()];

    const [totalMateri, allAssessments, mySubmissions, gradedSubs, jadwalHariIni] = await Promise.all([
      Material.countDocuments({ class: classId }),
      Assessment.find({ class: classId }).select('_id type deadline endTime').lean(),
      Submission.find({ student: userId }).select('assessment grade').lean(),
      Submission.find({ student: userId, grade: { $ne: null } }).select('grade').lean(),
      Schedule.find({ class: classId, day: today })
        .populate('teacher', 'username subject')
        .sort({ startTime: 1 })
        .lean(),
    ]);

    const totalAssessments = allAssessments.length;
    const tugasSelesai = mySubmissions.length;

    // Hitung pending & overdue
    const submittedIds = new Set(mySubmissions.map((s: any) => String(s.assessment)));
    const now = new Date();
    let pendingCount = 0;
    let overdueCount = 0;

    allAssessments.forEach((a: any) => {
      if (submittedIds.has(String(a._id))) return;
      const deadline = a.deadline || a.endTime;
      if (deadline && new Date(deadline) < now) {
        overdueCount++;
      } else {
        pendingCount++;
      }
    });

    const rataNilai =
      gradedSubs.length > 0
        ? Math.round(
            (gradedSubs.reduce((s: number, x: any) => s + (x.grade || 0), 0) /
              gradedSubs.length) *
              10
          ) / 10
        : 0;

    const progressPercent =
      totalAssessments > 0
        ? Math.round((tugasSelesai / totalAssessments) * 100)
        : 0;

    return NextResponse.json({
      success: true,
      data: {
        totalMateri,
        totalTugas: totalAssessments,
        tugasSelesai,
        rataNilai,
        totalAssessments,
        pendingCount,
        overdueCount,
        jadwalHariIni,
        today,
        progressPercent,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}