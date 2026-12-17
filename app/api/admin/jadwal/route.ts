// app/api/admin/jadwal/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Schedule from '@/models/Schedule';
import { getUserIdFromToken } from '@/lib/auth';
import { logHistory } from '@/lib/history';

export async function GET() {
  await connectDB();
  try {
    const schedules = await Schedule.find()
      .populate('teacher', 'username email subject')
      .populate('class', 'name grade major');
    return NextResponse.json({ success: true, data: schedules });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { teacher, class: classId, subject, day, startTime, endTime } = body;

    if (!teacher || !classId || !subject || !day || !startTime || !endTime) {
      return NextResponse.json({ success: false, message: 'Semua field wajib diisi' }, { status: 400 });
    }

    const existing = await Schedule.findOne({
      teacher,
      day,
      $or: [
        { startTime: { $lt: endTime, $gte: startTime } },
        { endTime: { $gt: startTime, $lte: endTime } },
      ],
    });
    if (existing) {
      return NextResponse.json({ success: false, message: 'Jadwal bentrok dengan jadwal lain untuk guru ini' }, { status: 400 });
    }

    const newSchedule = await Schedule.create({
      teacher,
      class: classId,
      subject,
      day,
      startTime,
      endTime,
    });

    await logHistory({
      userId,
      action: 'TAMBAH_JADWAL',
      targetType: 'JADWAL',
      targetId: newSchedule._id.toString(),
      details: `Menambah jadwal ${subject} hari ${day} (${startTime}-${endTime})`,
    });

    return NextResponse.json({ success: true, data: newSchedule }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}