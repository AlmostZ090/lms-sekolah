// app/api/murid/kelas/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Class from '@/models/Class';
import User from '@/models/User';
import Material from '@/models/Material';
import Assessment from '@/models/Assessment';
import { getUserIdFromToken } from '@/lib/auth';

export async function GET() {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const user = await User.findById(userId).populate({
      path: 'class',
      populate: [
        { path: 'homeroomTeacher', select: 'username email subject' },
        { path: 'students', select: 'username email' },
      ],
    });

    if (!user?.class) {
      return NextResponse.json({ success: true, data: { class: null } });
    }

    const kelas = user.class as any;
    const classId = kelas._id;

    // Ambil stats kelas (Hanya jumlah, tanpa nilai)
    const [totalMateri, totalAssessments] = await Promise.all([
      Material.countDocuments({ class: classId }),
      Assessment.countDocuments({ class: classId }),
    ]);

    // ===== AKTIVITAS TERBARU (materi + assesmen) =====
    const [recentMaterials, recentAssessments] = await Promise.all([
      Material.find({ class: classId })
        .populate('teacher', 'username subject')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Assessment.find({ class: classId })
        .populate('teacher', 'username subject')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const activities: any[] = [
      ...recentMaterials.map((m: any) => ({
        _id: m._id,
        kind: 'MATERI',
        title: m.title,
        description: m.description,
        createdAt: m.createdAt,
        teacher: m.teacher,
        fileUrl: m.fileUrl,
        fileName: m.fileName,
      })),
      ...recentAssessments.map((a: any) => ({
        _id: a._id,
        kind: 'ASSESMEN',
        type: a.type,
        title: a.title,
        description: a.description,
        createdAt: a.createdAt,
        deadline: a.deadline || a.endTime,
        teacher: a.teacher,
      })),
    ]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 6);

    // Filter classmates (exclude diri sendiri)
    const classmates = (kelas.students || []).filter(
      (s: any) => String(s._id) !== String(userId)
    );

    return NextResponse.json({
      success: true,
      data: {
        class: {
          _id: kelas._id,
          name: kelas.name,
          grade: kelas.grade,
          major: kelas.major,
          academicYear: kelas.academicYear,
          homeroomTeacher: kelas.homeroomTeacher,
          totalStudents: kelas.students?.length || 0,
          classmates,
        },
        stats: {
          totalMateri,
          totalAssessments,
          totalStudents: kelas.students?.length || 0,
          // classAverage sengaja dihilangkan
        },
        activities,
        // comparison & myOverall sengaja dihilangkan
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}