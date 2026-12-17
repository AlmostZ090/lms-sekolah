// lib/auth.ts
import { jwtVerify } from 'jose';
import { cookies } from 'next/headers';

export async function getUserIdFromToken(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token) return null;

    const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'rahasia');
    const { payload } = await jwtVerify(token, secret);
    return payload.id as string;
  } catch (error) {
    console.error('Error verifying token:', error);
    return null;
  }
}