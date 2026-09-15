import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { adminErrorResponse } from '@/lib/admin-response';
import { getIntegrationSnapshot, integrationConfig } from '@/lib/integrations/snapshot';

export async function GET(request) {
  const authErr = await requireAuth(request);
  if (authErr) return authErr;
  try {
    const [snapshot, config] = await Promise.all([
      getIntegrationSnapshot(),
      Promise.resolve(integrationConfig()),
    ]);
    return NextResponse.json({ snapshot, config });
  } catch (error) {
    return adminErrorResponse(error, 'Unable to load integration snapshot');
  }
}
