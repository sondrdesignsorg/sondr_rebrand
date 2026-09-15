import { NextResponse } from 'next/server';
import { getAllProjects, saveProject, generateProjectId } from '@/lib/projects';
import { getAllMembers } from '@/lib/members';
import { requireAuth } from '@/lib/auth';
import { adminErrorResponse, validationError } from '@/lib/admin-response';
import { normalizeRepo, normalizeUrl, normalizeVercelId } from '@/lib/integrations/normalize';

const PROJECT_STATUSES = new Set(['Pitched', 'Active', 'On Hold', 'Completed']);

export async function GET(request) {
  const authErr = await requireAuth(request);
  if (authErr) return authErr;
  try {
    return NextResponse.json(await getAllProjects());
  } catch (error) {
    return adminErrorResponse(error, 'Unable to load projects');
  }
}

export async function POST(request) {
  const authErr = await requireAuth(request);
  if (authErr) return authErr;
  try {
    const data = await request.json();
    if (!data.name?.trim()) return validationError('Project name is required');
    const status = data.status || 'Pitched';
    if (!PROJECT_STATUSES.has(status)) return validationError('Invalid project status');
    const memberIds = Array.isArray(data.memberIds) ? [...new Set(data.memberIds)] : [];
    const members = await getAllMembers();
    const validMemberIds = new Set(members.map(member => member.id));
    if (memberIds.some(id => !validMemberIds.has(id))) {
      return validationError('One or more assigned members do not exist');
    }
    const id = generateProjectId(data.name);
    const now = new Date().toISOString();
    await saveProject(id, {
      name: data.name.trim(),
      client: data.client?.trim() || '',
      status,
      description: data.description?.trim() || '',
      dueDate: data.dueDate || '',
      budget: data.budget || '',
      memberIds,
      gitRepo: normalizeRepo(data.gitRepo),
      liveUrl: normalizeUrl(data.liveUrl),
      vercelProjectId: normalizeVercelId(data.vercelProjectId),
      vercelProjectUrl: normalizeUrl(data.vercelProjectUrl),
      id,
      createdAt: now,
      updatedAt: now,
    });
    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    return adminErrorResponse(error, 'Unable to add project');
  }
}
