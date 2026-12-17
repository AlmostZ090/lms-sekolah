// app/api/guru/materi/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Material from '@/models/Material';
import Class from '@/models/Class';
import { getUserIdFromToken } from '@/lib/auth';
import { logHistory } from '@/lib/history';

export async function GET() {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const materials = await Material.find({ teacher: userId })
      .populate('class', 'name grade major')
      .sort({ createdAt: -1 });
    return NextResponse.json({ success: true, data: materials });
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
    const { class: classId, title, description, fileUrl, fileName, fileType } = body;

    if (!classId || !title || !fileUrl) {
      return NextResponse.json({ success: false, message: 'Data tidak lengkap' }, { status: 400 });
    }

    const material = await Material.create({
      teacher: userId,
      class: classId,
      title,
      description,
      fileUrl,
      fileName,
      fileType,
    });

    const kelas = await Class.findById(classId).select('name');
    await logHistory({
      userId,
      action: 'UPLOAD_MATERI',
      targetType: 'MATERI',
      targetId: material._id.toString(),
      details: `Mengupload materi "${title}" ke kelas ${kelas?.name || '-'}`,
    });

    return NextResponse.json({ success: true, data: material }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}