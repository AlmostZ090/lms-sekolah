// app/api/murid/jadwal/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Schedule from '@/models/Schedule';
import User from '@/models/User';
import { getUserIdFromToken } from '@/lib/auth';

const DAY_ORDER = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export async function GET() {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const user = await User.findById(userId);
    if (!user?.class) {
      return NextResponse.json({ success: true, data: { schedules: [], today: '' } });
    }

    const schedules = await Schedule.find({ class: user.class })
      .populate('teacher', 'username subject')
      .populate('class', 'name grade major')
      .sort({ startTime: 1 })
      .lean();

    const sorted = [...schedules].sort((a: any, b: any) => {
      const dayDiff = DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day);
      if (dayDiff !== 0) return dayDiff;
      return a.startTime.localeCompare(b.startTime);
    });

    const hariIndo = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const today = hariIndo[new Date().getDay()];

    return NextResponse.json({
      success: true,
      data: { schedules: sorted, today },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}