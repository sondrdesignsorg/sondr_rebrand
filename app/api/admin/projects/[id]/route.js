import { NextResponse } from 'next/server';
import { getProject, saveProject, deleteProject } from '@/lib/projects';
import { getAllMembers } from '@/lib/members';
import { requireAuth } from '@/lib/auth';
import { sendProjectStatusEmail } from '@/lib/email';
import { getAllTasks, deleteTask } from '@/lib/tasks';
import { adminErrorResponse, adminReadErrorResponse, validationError } from '@/lib/admin-response';
import { normalizeRepo, normalizeUrl, normalizeVercelId } from '@/lib/integrations/normalize';

const PROJECT_STATUSES = new Set(['Pitched', 'Active', 'On Hold', 'Completed']);

export async function GET(request, { params }) {
  const authErr = await requireAuth(request);
  if (authErr) return authErr;
  const { id } = await params;
  try {
    const project = await getProject(id);
    return NextResponse.json(project);
  } catch (error) {
    return adminReadErrorResponse(error, 'Unable to load project');
  }
}

export async function PUT(request, { params }) {
  const authErr = await requireAuth(request);
  if (authErr) return authErr;
  const { id } = await params;
  try {
    const body = await request.json();
    if (!body.name?.trim()) return validationError('Project name is required');
    const status = body.status || 'Pitched';
    if (!PROJECT_STATUSES.has(status)) return validationError('Invalid project status');
    const memberIds = Array.isArray(body.memberIds) ? [...new Set(body.memberIds)] : [];
    const allMembers = await getAllMembers();
    const validMemberIds = new Set(allMembers.map(member => member.id));
    if (memberIds.some(memberId => !validMemberIds.has(memberId))) {
      return validationError('One or more assigned members do not exist');
    }
    const prev = await getProject(id);
    const project = {
      ...prev,
      name: body.name.trim(),
      client: body.client?.trim() || '',
      status,
      description: body.description?.trim() || '',
      dueDate: body.dueDate || '',
      budget: body.budget || '',
      memberIds,
      gitRepo: normalizeRepo(body.gitRepo),
      liveUrl: normalizeUrl(body.liveUrl),
      vercelProjectId: normalizeVercelId(body.vercelProjectId),
      vercelProjectUrl: normalizeUrl(body.vercelProjectUrl),
      id,
    };
    await saveProject(id, project);

    if (body.status !== prev.status && project.memberIds?.length) {
      const assigned = allMembers.filter(m => project.memberIds.includes(m.id) && m.email);
      sendProjectStatusEmail(project, assigned).catch(() => {});
    }

    return NextResponse.json({ id });
  } catch (error) {
    return adminErrorResponse(error, 'Unable to update project');
  }
}

export async function DELETE(request, { params }) {
  const authErr = await requireAuth(request);
  if (authErr) return authErr;
  const { id } = await params;
  try {
    const tasks = await getAllTasks({ projectId: id });
    await Promise.all(tasks.map(task => deleteTask(task.id)));
    await deleteProject(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return adminErrorResponse(error, 'Unable to delete project');
  }
}
