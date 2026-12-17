// app/api/admin/kelas/import/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Class from '@/models/Class';
import User from '@/models/User';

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
      errors: [] as { row: number; name: string; message: string }[],
    };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 1;

      try {
        const { name, grade, major, academicYear, homeroomTeacherUsername } = row;

        if (!name || !grade || !major || !academicYear) {
          results.failed++;
          results.errors.push({ row: rowNum, name: name || '-', message: 'Data tidak lengkap' });
          continue;
        }

        const existing = await Class.findOne({ name, academicYear });
        if (existing) {
          results.failed++;
          results.errors.push({ row: rowNum, name, message: 'Kelas sudah ada' });
          continue;
        }

        // Cari wali kelas (opsional)
        let homeroomTeacher = null;
        if (homeroomTeacherUsername) {
          const teacher = await User.findOne({
            username: homeroomTeacherUsername.toLowerCase(),
            role: 'GURU',
          });
          if (!teacher) {
            results.failed++;
            results.errors.push({ row: rowNum, name, message: `Guru "${homeroomTeacherUsername}" tidak ditemukan` });
            continue;
          }
          homeroomTeacher = teacher._id;
        }

        await Class.create({
          name,
          grade,
          major,
          academicYear,
          homeroomTeacher,
          students: [],
        });

        results.success++;
      } catch (err: any) {
        results.failed++;
        results.errors.push({ row: rowNum, name: row.name || '-', message: err.message });
      }
    }

    return NextResponse.json({ success: true, data: results });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}