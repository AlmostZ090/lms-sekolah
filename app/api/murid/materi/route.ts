// app/api/murid/materi/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Material from '@/models/Material';
import User from '@/models/User';
import { getUserIdFromToken } from '@/lib/auth';

export async function GET() {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const user = await User.findById(userId);
    if (!user?.class) return NextResponse.json({ success: true, data: [] });

    const materials = await Material.find({ class: user.class })
      .populate('teacher', 'username subject')
      .populate('class', 'name grade major')
      .sort({ createdAt: -1 });

    return NextResponse.json({ success: true, data: materials });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}