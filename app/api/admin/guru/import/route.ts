// app/api/admin/guru/import/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
  await connectDB();
  try {
    const body = await request.json();
    const rows: any[] = body.rows || [];

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ success: false, message: 'Tidak ada data' }, { status: 400 });
    }

    const results = {
      success: 0,
      failed: 0,
      errors: [] as { row: number; username: string; message: string }[],
    };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 1;

      try {
        // 1. Ubah 'subject' menjadi 'subjects' (sesuai template CSV baru)
        const { username, email, password, subjects } = row;

        if (!username || !email || !password) {
          results.failed++;
          results.errors.push({ row: rowNum, username: username || '-', message: 'Data tidak lengkap' });
          continue;
        }

        const existing = await User.findOne({
          $or: [{ username: username.toLowerCase() }, { email: email.toLowerCase() }],
        });
        if (existing) {
          results.failed++;
          results.errors.push({ row: rowNum, username, message: 'Username atau email sudah terdaftar' });
          continue;
        }

        // 2. Pecah teks CSV menjadi Array. 
        // Contoh: "Matematika, Fisika" -> ["Matematika", "Fisika"]
        const subjectsArray = subjects
          ? subjects.split(',').map((s: string) => s.trim()).filter(Boolean)
          : [];

        const hashed = await bcrypt.hash(password, 10);
        await User.create({
          username: username.toLowerCase(),
          email: email.toLowerCase(),
          password: hashed,
          role: 'GURU',
          subjects: subjectsArray, // 3. Simpan sebagai Array
        });

        results.success++;
      } catch (err: any) {
        results.failed++;
        results.errors.push({ row: rowNum, username: row.username || '-', message: err.message });
      }
    }

    return NextResponse.json({ success: true, data: results });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}