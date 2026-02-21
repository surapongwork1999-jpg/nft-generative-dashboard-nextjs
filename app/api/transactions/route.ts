import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Transaction from "@/models/Transaction";

/**
 * GET /api/transactions?projectId=xxx
 * Fetch transaction history for a specific project
 */
export async function GET(req: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");
    const limit = parseInt(searchParams.get("limit") || "20");

    if (!projectId) {
      return NextResponse.json({ error: "projectId is required" }, { status: 400 });
    }

    const transactions = await Transaction.find({ projectID: projectId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .select("transactionAddress status amount createdAt");

    return NextResponse.json(transactions, { status: 200 });
  } catch (error: any) {
    console.error("❌ Error fetching transactions:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch transactions" },
      { status: 500 }
    );
  }
}
