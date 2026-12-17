// app/api/admin/guru/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import bcrypt from 'bcryptjs';
import { getUserIdFromToken } from '@/lib/auth';
import { logHistory } from '@/lib/history';

export async function GET() {
  await connectDB();
  try {
    const guru = await User.find({ role: 'GURU' })
      .select('-password')
      .sort({ username: 1 });
    return NextResponse.json({ success: true, data: guru });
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
    const { username, email, password, role, subjects } = body; // Ganti jadi subjects

    if (!username || !email || !password) {
      return NextResponse.json(
        { success: false, message: 'Username, email, dan password wajib diisi' },
        { status: 400 }
      );
    }

    const existingUsername = await User.findOne({ username: username.toLowerCase() });
    if (existingUsername) {
      return NextResponse.json({ success: false, message: 'Username sudah terdaftar' }, { status: 400 });
    }

    const existingEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      return NextResponse.json({ success: false, message: 'Email sudah terdaftar' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      password: hashedPassword,
      role: role || 'GURU',
      subjects: Array.isArray(subjects) ? subjects : [], // Pastikan array
    });

    await logHistory({
      userId,
      action: 'TAMBAH_GURU',
      targetType: 'USER',
      targetId: newUser._id.toString(),
      details: `Menambah guru "${username}"`,
    });

    const { password: _, ...userWithoutPassword } = newUser.toObject();
    return NextResponse.json({ success: true, data: userWithoutPassword }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}