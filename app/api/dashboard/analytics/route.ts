import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Transaction from "@/models/Transaction";
import Project from "@/models/Project";

/**
 * GET /api/dashboard/analytics?walletAddress=xxx
 * Get detailed analytics for dashboard
 */
export async function GET(req: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const walletAddress = searchParams.get("walletAddress");

    if (!walletAddress) {
      return NextResponse.json({ error: "walletAddress is required" }, { status: 400 });
    }

    // Find user's projects
    const projects = await Project.find({
      creator: { $exists: true }
    }).select("_id mintedCount projectSupply");

    const projectIds = projects.map((p) => p._id);

    // Total transactions
    const totalTransactions = await Transaction.countDocuments({
      projectID: { $in: projectIds },
      status: "success"
    });

    // Total NFTs minted
    const totalMinted = projects.reduce((sum, p) => sum + (p.mintedCount || 0), 0);

    // Recent transactions (last 20)
    const recentTransactions = await Transaction.find({
      projectID: { $in: projectIds }
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate("projectID", "projectName")
      .select("transactionAddress status amount createdAt projectID");

    // Mints by project (top 5)
    const mintsByProject = await Transaction.aggregate([
      { $match: { projectID: { $in: projectIds }, status: "success" } },
      { $group: { _id: "$projectID", count: { $sum: "$amount" } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    // Populate project names
    const enrichedMintsByProject = await Promise.all(
      mintsByProject.map(async (item) => {
        const project = await Project.findById(item._id).select("projectName");
        return {
          projectName: project?.projectName || "Unknown",
          count: item.count
        };
      })
    );

    // Average mint price over last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const transactionsLast7Days = await Transaction.find({
      projectID: { $in: projectIds },
      status: "success",
      createdAt: { $gte: sevenDaysAgo }
    }).populate("projectID", "price");

    const totalPrice = transactionsLast7Days.reduce((sum, tx) => {
      const price = (tx.projectID as any)?.price || 0;
      return sum + (price * tx.amount);
    }, 0);
    const totalMints = transactionsLast7Days.reduce((sum, tx) => sum + tx.amount, 0);
    const averagePrice = totalMints > 0 ? totalPrice / totalMints : 0;

    // Average mints per day over last 7 days
    const averageMintsPerDay = totalMints / 7;

    return NextResponse.json(
      {
        totalTransactions,
        totalMinted,
        recentTransactions,
        mintsByProject: enrichedMintsByProject,
        averagePrice,
        averageMintsPerDay
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("❌ Error fetching analytics:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}
