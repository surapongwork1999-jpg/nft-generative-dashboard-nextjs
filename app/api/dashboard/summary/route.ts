import { NextResponse } from 'next/server';
import dbConnect from '@/utils/dbConnect';
import Project from '@/models/Project';
import User from '@/models/User';
import Transaction from '@/models/Transaction';

export async function GET(request: Request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const walletAddress = searchParams.get('walletAddress');

    if (!walletAddress) {
      return NextResponse.json(
        { message: "Wallet address is required." },
        { status: 400 }
      );
    }

    const user = await User.findOne({ walletAddress: walletAddress.toLowerCase() });

    if (!user) {
      return NextResponse.json(
        { totalProjects: 0, totalMinted: 0, soldOutProjects: 0 },
        { status: 200 }
      );
    }

    const userProjects = await Project.find({ creator: user._id });

    const totalProjects = userProjects.length;

    let totalMinted = 0;
    let soldOutProjects = 0;

    for (const project of userProjects) {
      totalMinted += project.mintedCount; // Sum mintedCount from each project
      if (project.mintedCount >= (project.projectSupply || 0) && (project.projectSupply || 0) > 0) {
        soldOutProjects++;
      }
    }

    return NextResponse.json({
      totalProjects,
      totalMinted,
      soldOutProjects,
    });

  } catch (error) {
    console.error("Failed to fetch dashboard summary:", error);
    return NextResponse.json(
      { message: "Failed to fetch dashboard summary." },
      { status: 500 }
    );
  }
}
