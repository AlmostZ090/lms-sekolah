// app/api/guru/pending/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Assessment from '@/models/Assessment';
import Submission from '@/models/Submission';
import { getUserIdFromToken } from '@/lib/auth';

export async function GET() {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    // Assesmen milik guru ini
    const myAssessments = await Assessment.find({ teacher: userId }).select('_id title type deadline class');
    const assessmentIds = myAssessments.map((a) => a._id);

    // Submission yang belum dinilai
    const ungraded = await Submission.find({
      assessment: { $in: assessmentIds },
      grade: null,
    })
      .populate('student', 'username')
      .populate({
        path: 'assessment',
        select: 'title type',
      })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    // Assesmen yang deadlinenya < 7 hari dari sekarang
    const now = new Date();
    const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const upcoming = myAssessments
      .filter((a: any) => a.deadline && a.deadline >= now && a.deadline <= next7Days)
      .sort((a: any, b: any) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

    return NextResponse.json({
      success: true,
      data: {
        ungraded,
        upcoming,
        totalUngraded: ungraded.length,
        totalUpcoming: upcoming.length,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}