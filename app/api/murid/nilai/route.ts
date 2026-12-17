// app/api/murid/nilai/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Submission from '@/models/Submission';
import { getUserIdFromToken } from '@/lib/auth';

export async function GET() {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const subs = await Submission.find({ student: userId })
      .populate({
        path: 'assessment',
        select: 'title type maxScore class',
        populate: { path: 'class', select: 'name grade major' },
      })
      .sort({ createdAt: -1 });

    return NextResponse.json({ success: true, data: subs });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}