import { NextResponse } from 'next/server';
import dbConnect from '@/utils/dbConnect';
import Project from '@/models/Project';
import '@/models/User'; // register User model for population

// GET /api/projects/[projectId]
export async function GET(request: Request, context: { params: Promise<{ projectId: string }> }) {
  try {
    await dbConnect();
    const { projectId } = await context.params;

    const project = await Project.findById(projectId).populate('creator', 'walletAddress');

    if (!project) {
      return NextResponse.json({ message: 'Project not found.' }, { status: 404 });
    }

    return NextResponse.json(project);
  } catch (error) {
    console.error('Failed to fetch project:', error);
    return NextResponse.json({ message: 'Failed to fetch project.' }, { status: 500 });
  }
}

// PUT /api/projects/[projectId]
export async function PUT(request: Request, context: { params: Promise<{ projectId: string }> }) {
  try {
    await dbConnect();
    const { projectId } = await context.params;
    const body = await request.json();

    const updatedProject = await Project.findByIdAndUpdate(projectId, body, { new: true, runValidators: true });

    if (!updatedProject) {
      return NextResponse.json({ message: 'Project not found.' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Project updated successfully', project: updatedProject });
  } catch (error) {
    console.error('Failed to update project:', error);
    if (error instanceof Error && error.name === 'ValidationError') {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }
    return NextResponse.json({ message: 'Failed to update project.' }, { status: 500 });
  }
}

// DELETE /api/projects/[projectId]
export async function DELETE(request: Request, context: { params: Promise<{ projectId: string }> }) {
  try {
    await dbConnect();
    const { projectId } = await context.params;

    const deletedProject = await Project.findByIdAndDelete(projectId);

    if (!deletedProject) {
      return NextResponse.json({ message: 'Project not found.' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Failed to delete project:', error);
    return NextResponse.json({ message: 'Failed to delete project.' }, { status: 500 });
  }
}