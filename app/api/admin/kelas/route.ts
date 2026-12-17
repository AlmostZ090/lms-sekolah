// app/api/admin/kelas/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Class from '@/models/Class';
import User from '@/models/User';
import { getUserIdFromToken } from '@/lib/auth';
import { logHistory } from '@/lib/history';

export async function GET() {
  await connectDB();
  try {
    const classes = await Class.find()
      .populate('homeroomTeacher', 'username email')
      .populate('students', 'username email');
    return NextResponse.json({ success: true, data: classes });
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
    const { name, grade, major, homeroomTeacher, students, academicYear } = body;

    if (!name || !grade || !major || !academicYear) {
      return NextResponse.json({ success: false, message: 'Semua field wajib diisi' }, { status: 400 });
    }

    if (homeroomTeacher) {
      const teacher = await User.findById(homeroomTeacher);
      if (!teacher || teacher.role !== 'GURU') {
        return NextResponse.json({ success: false, message: 'Wali kelas harus berrole GURU' }, { status: 400 });
      }
    }

    const newClass = await Class.create({
      name,
      grade,
      major,
      homeroomTeacher: homeroomTeacher || null,
      students: students || [],
      academicYear,
    });

    await logHistory({
      userId,
      action: 'TAMBAH_KELAS',
      targetType: 'KELAS',
      targetId: newClass._id.toString(),
      details: `Menambah kelas ${name} (${grade} ${major})`,
    });

    return NextResponse.json({ success: true, data: newClass }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}