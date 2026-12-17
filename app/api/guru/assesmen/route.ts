// app/api/guru/assesmen/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Assessment from '@/models/Assessment';
import Class from '@/models/Class';
import Submission from '@/models/Submission';
import { getUserIdFromToken } from '@/lib/auth';
import { logHistory } from '@/lib/history';

const TYPE_LABEL: Record<string, string> = {
  KUIS: 'Kuis',
  UJIAN: 'Ujian',
  TUGAS: 'Tugas',
  PROJECT: 'Project',
};

export async function GET() {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const list = await Assessment.find({ teacher: userId })
      .populate('class', 'name grade major')
      .sort({ createdAt: -1 });

    const data = await Promise.all(
      list.map(async (a: any) => {
        const [submissionCount, gradedCount, totalStudents] = await Promise.all([
          Submission.countDocuments({ assessment: a._id }),
          Submission.countDocuments({ assessment: a._id, grade: { $ne: null } }),
          Class.findById(a.class).then((c) => c?.students?.length || 0),
        ]);
        return { ...a.toObject(), submissionCount, gradedCount, totalStudents };
      })
    );

    return NextResponse.json({ success: true, data });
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
    const {
      class: classId, type, title, description,
      fileUrl, fileName, deadline, startTime, endTime, maxScore,
      questions,
    } = body;

    if (!classId || !type || !title) {
      return NextResponse.json({ success: false, message: 'Data tidak lengkap' }, { status: 400 });
    }
    if (!['KUIS', 'UJIAN', 'TUGAS', 'PROJECT'].includes(type)) {
      return NextResponse.json({ success: false, message: 'Tipe tidak valid' }, { status: 400 });
    }

    let finalQuestions: any[] = [];
    if (type === 'KUIS' || type === 'UJIAN') {
      if (!Array.isArray(questions) || questions.length === 0) {
        return NextResponse.json(
          { success: false, message: 'Minimal 1 soal untuk Kuis/Ujian' },
          { status: 400 }
        );
      }

      finalQuestions = questions.map((q: any) => {
        if (q.type === 'PG') {
          if (!q.question || !Array.isArray(q.options) || q.options.length < 2) {
            throw new Error('Soal PG harus memiliki minimal 2 opsi');
          }
          if (q.correctAnswer === undefined || q.correctAnswer === null || q.correctAnswer < 0) {
            throw new Error('Soal PG harus punya jawaban benar');
          }
          return {
            type: 'PG',
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer,
            points: q.points || 1,
          };
        }
        if (!q.question) throw new Error('Soal essai tidak boleh kosong');
        return {
          type: 'ESSAY',
          question: q.question,
          points: q.points || 1,
        };
      });
    }

    const doc = await Assessment.create({
      teacher: userId,
      class: classId,
      type,
      title,
      description: description || '',
      fileUrl: fileUrl || '',
      fileName: fileName || '',
      deadline: deadline ? new Date(deadline) : null,
      startTime: startTime ? new Date(startTime) : null,
      endTime: endTime ? new Date(endTime) : null,
      maxScore: maxScore || 100,
      questions: finalQuestions,
    });

    const kelas = await Class.findById(classId).select('name');
    await logHistory({
      userId,
      action: `BUAT_${type}`,
      targetType: 'ASSESMEN',
      targetId: doc._id.toString(),
      details: `Membuat ${TYPE_LABEL[type] || type} "${title}" untuk kelas ${kelas?.name || '-'}`,
    });

    return NextResponse.json({ success: true, data: doc }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}