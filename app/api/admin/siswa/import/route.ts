// app/api/admin/siswa/import/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import Class from '@/models/Class';
import bcrypt from 'bcryptjs';

interface ImportRow {
  username: string;
  email: string;
  password: string;
  className?: string;
  role?: string;
}

export async function POST(request: Request) {
  await connectDB();
  try {
    const body = await request.json();
    const rows: ImportRow[] = body.rows || [];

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
        const { username, email, password, className, role } = row;

        if (!username || !email || !password) {
          results.failed++;
          results.errors.push({ row: rowNum, username: username || '-', message: 'Data tidak lengkap' });
          continue;
        }

        // Cek duplikat
        const existing = await User.findOne({
          $or: [{ username: username.toLowerCase() }, { email: email.toLowerCase() }],
        });
        if (existing) {
          results.failed++;
          results.errors.push({
            row: rowNum,
            username,
            message: 'Username atau email sudah terdaftar',
          });
          continue;
        }

        // Cari kelas by name (opsional)
        let classId: any = null;
        if (className) {
          const found = await Class.findOne({ name: className });
          if (found) classId = found._id;
        }

        const hashed = await bcrypt.hash(password, 10);
        const created = await User.create({
          username: username.toLowerCase(),
          email: email.toLowerCase(),
          password: hashed,
          role: role || 'MURID',
          class: classId,
        });

        // Sync ke Class.students
        if (classId) {
          await Class.findByIdAndUpdate(classId, {
            $addToSet: { students: created._id },
          });
        }

        results.success++;
      } catch (err: any) {
        results.failed++;
        results.errors.push({
          row: rowNum,
          username: row.username || '-',
          message: err.message || 'Error',
        });
      }
    }

    return NextResponse.json({ success: true, data: results });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}