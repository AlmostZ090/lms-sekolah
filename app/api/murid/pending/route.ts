// app/api/murid/pending/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Assessment from '@/models/Assessment';
import Submission from '@/models/Submission';
import User from '@/models/User';
import { getUserIdFromToken } from '@/lib/auth';

export async function GET() {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const user = await User.findById(userId);
    if (!user?.class) {
      return NextResponse.json({
        success: true,
        data: { pending: [], upcoming: [], overdue: [] },
      });
    }

    // Semua assesmen kelas murid
    const allAssessments = await Assessment.find({ class: user.class })
      .populate('teacher', 'username subject')
      .lean();

    // Submission murid ini
    const mySubmissions = await Submission.find({ student: userId }).select('assessment');
    const submittedIds = new Set(mySubmissions.map((s: any) => String(s.assessment)));

    const now = new Date();
    const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Klasifikasi
    const pending: any[] = [];    // belum dikerjakan, deadline masih jauh / belum lewat
    const upcoming: any[] = [];   // deadline < 7 hari, belum dikerjakan
    const overdue: any[] = [];    // sudah lewat deadline, belum dikerjakan

    allAssessments.forEach((a: any) => {
      if (submittedIds.has(String(a._id))) return;

      const deadline = a.deadline || a.endTime;

      const item = {
        _id: a._id,
        title: a.title,
        type: a.type,
        description: a.description,
        deadline,
        teacher: a.teacher,
        maxScore: a.maxScore,
      };

      if (deadline && new Date(deadline) < now) {
        overdue.push(item);
      } else if (deadline && new Date(deadline) <= next7Days) {
        upcoming.push(item);
      } else {
        pending.push(item);
      }
    });

    // Sort: overdue & upcoming by deadline
    overdue.sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
    upcoming.sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

    return NextResponse.json({
      success: true,
      data: {
        pending,
        upcoming,
        overdue,
        totalPending: pending.length + upcoming.length + overdue.length,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}