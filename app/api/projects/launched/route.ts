import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Project from "@/models/Project";

export async function GET() {
    try {
        await dbConnect();

        // Find all projects that have been launched and select specific fields including supply
        const launchedProjects = await Project.find({ launched: true })
            .select("projectName description thumbnail contractAddress projectERC twitter discord telegram mintedCount projectSupply mintTime")
            .sort({ launchedDate: -1 }); // Sort by most recently launched

        return NextResponse.json(launchedProjects, { status: 200 });

    } catch (error: any) {
        console.error("❌ API Error fetching launched projects:", error);
        return NextResponse.json({ error: error.message || "Failed to fetch launched projects" }, { status: 500 });
    }
}
