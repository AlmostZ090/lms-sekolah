// lib/history.ts
import History from '@/models/History';

interface LogParams {
  userId: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  details: string;
}

export async function logHistory({
  userId,
  action,
  targetType,
  targetId,
  details,
}: LogParams): Promise<void> {
  try {
    if (!userId) return;

    await History.create({
      user: userId,
      action,
      targetType,
      targetId: targetId || null,
      details,
    });
  } catch (error) {
    console.error('Failed to log history:', error);
  }
}