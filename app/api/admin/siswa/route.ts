// app/api/admin/siswa/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import Class from '@/models/Class';
import bcrypt from 'bcryptjs';
import { getUserIdFromToken } from '@/lib/auth';
import { logHistory } from '@/lib/history';
import mongoose from 'mongoose';

export async function GET() {
  await connectDB();
  try {
    const siswa = await User.find({ role: 'MURID' })
      .select('-password')
      .populate('class', 'name grade major')
      .sort({ username: 1 });
    return NextResponse.json({ success: true, data: siswa });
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
    const { username, email, password, role, class: classId } = body;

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

    let validClassId: string | null = null;
    if (classId) {
      if (!mongoose.Types.ObjectId.isValid(classId)) {
        return NextResponse.json({ success: false, message: 'ID kelas tidak valid' }, { status: 400 });
      }
      const kelas = await Class.findById(classId);
      if (!kelas) {
        return NextResponse.json({ success: false, message: 'Kelas tidak ditemukan' }, { status: 404 });
      }
      validClassId = classId;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      password: hashedPassword,
      role: role || 'MURID',
      class: validClassId,
    });

    if (validClassId) {
      await Class.findByIdAndUpdate(
        validClassId,
        { $addToSet: { students: newUser._id } },
        { new: true }
      );
    }

    await logHistory({
      userId,
      action: 'TAMBAH_SISWA',
      targetType: 'USER',
      targetId: newUser._id.toString(),
      details: `Menambah siswa "${username}"${validClassId ? ` ke kelas` : ''}`,
    });

    const { password: _, ...userWithoutPassword } = newUser.toObject();
    return NextResponse.json({ success: true, data: userWithoutPassword }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}