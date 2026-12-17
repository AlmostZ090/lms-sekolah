// app/api/admin/history/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import History from '@/models/History';

export async function GET(request: Request) {
  await connectDB();
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '10');

    const histories = await History.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('user', 'username email role');

    return NextResponse.json({ success: true, data: histories });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}