import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Project from "@/models/Project";

export async function GET(request: Request, context: { params: Promise<{ address: string }> }) {
    try {
        await dbConnect();
        const { address } = await context.params;

        if (!address) {
            return NextResponse.json({ error: "Contract address is required" }, { status: 400 });
        }

        const project = await Project.findOne({ contractAddress: address });

        if (!project) {
            return NextResponse.json({ error: "Project not found for the given contract address" }, { status: 404 });
        }

        return NextResponse.json(project, { status: 200 });

    } catch (error: any) {
        console.error("❌ API Error fetching project by contract:", error);
        return NextResponse.json({ error: error.message || "Failed to fetch project" }, { status: 500 });
    }
}
