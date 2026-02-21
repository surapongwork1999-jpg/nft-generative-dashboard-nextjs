import { NextResponse } from 'next/server';
import dbConnect from '@/utils/dbConnect';
import Project from '@/models/Project';
import User from '@/models/User';

export async function POST(request: Request) {
  try {
    await dbConnect();

    const body = await request.json();
    const { creatorWalletAddress, ...projectData } = body;

    if (!creatorWalletAddress) {
      return NextResponse.json(
        { message: 'Creator wallet address is required.' },
        { status: 400 }
      );
    }

    // Find the user by their wallet address to get their _id
    const creator = await User.findOne({ walletAddress: creatorWalletAddress.toLowerCase() });

    if (!creator) {
      return NextResponse.json(
        { message: 'Creator not found. Please ensure the user is logged in.' },
        { status: 404 }
      );
    }

    // Create a new project with the validated data and the creator's ID
    const newProject = new Project({
      ...projectData,
      creator: creator._id, // Assign the user's ObjectId as the creator
    });

    await newProject.save();

    return NextResponse.json(
      { message: 'Project created successfully', project: newProject },
      { status: 201 }
    );

  } catch (error) {
    console.error('Project creation API error:', error);
    // Provide more specific error messages if possible, e.g., from validation
    if (error instanceof Error && error.name === 'ValidationError') {
        return NextResponse.json({ message: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { message: 'An error occurred on the server.' },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const walletAddress = searchParams.get('walletAddress');

    if (!walletAddress) {
      return NextResponse.json(
        { message: "Wallet address is required as a query parameter." },
        { status: 400 }
      );
    }

    const user = await User.findOne({ walletAddress: walletAddress.toLowerCase() });

    if (!user) {
      // If user not found, they have no projects. Return empty array.
      return NextResponse.json([]);
    }

    const projects = await Project.find({ creator: user._id }).sort({ createdAt: -1 });

    return NextResponse.json(projects);

  } catch (error) {
    console.error("Failed to fetch projects:", error);
    return NextResponse.json(
      { message: "Failed to fetch projects." },
      { status: 500 }
    );
  }
}
