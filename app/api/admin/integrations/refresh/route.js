import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { adminErrorResponse } from '@/lib/admin-response';
import { refreshIntegrationSnapshot } from '@/lib/integrations/snapshot';

export const maxDuration = 300;

function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function cronAuthorized(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  return constantTimeEqual(token, secret);
}

export async function GET(request) {
  const sessionOk = !(await requireAuth(request));
  if (!sessionOk && !cronAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(request.url);
    const forceHealth = searchParams.get('force') === '1';
    const result = await refreshIntegrationSnapshot({ forceHealth });
    return NextResponse.json(result);
  } catch (error) {
    return adminErrorResponse(error, 'Unable to refresh integration snapshot');
  }
}
