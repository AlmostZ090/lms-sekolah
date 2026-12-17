// app/api/auth/logout/route.ts
import { NextResponse } from 'next/server';

export async function POST() {
  try {
    // Buat response sukses
    const response = NextResponse.json({
      success: true,
      message: 'Logout berhasil',
    });

    // Hapus cookie 'token'
    response.cookies.delete('token');

    return response;
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Terjadi kesalahan saat logout',
      },
      { status: 500 }
    );
  }
}