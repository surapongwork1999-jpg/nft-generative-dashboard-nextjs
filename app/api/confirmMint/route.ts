import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Project from "@/models/Project";
import Transaction from "@/models/Transaction";

/**
 * POST /api/confirmMint
 * Called AFTER blockchain transaction succeeds
 * Updates mintedCount in DB and creates Transaction record
 */
export async function POST(req: Request) {
  try {
    await dbConnect();
    const { projectId, tokenId, userAddress, txHash } = await req.json();

    if (!projectId) {
      return NextResponse.json({ error: "Project ID is required" }, { status: 400 });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // --- ERC-721: Update combinations and mint count ---
    if (project.projectERC === "721") {
      // For ERC-721, we don't have combinationKey from client
      // Just increment the count (combination was already tracked during generation)
      project.mintedCount++;
      await project.save();
    }
    // --- ERC-1155: Update token item mint count ---
    else if (project.projectERC === "1155") {
      if (tokenId === undefined || tokenId === null) {
        return NextResponse.json(
          { error: "tokenId is required for ERC-1155" },
          { status: 400 }
        );
      }

      if (!project.assets?.items || !project.assets.items[tokenId]) {
        return NextResponse.json(
          { error: "Invalid token ID or no assets configured" },
          { status: 400 }
        );
      }

      // Increment both item-level and project-level mint counts
      project.assets.items[tokenId].mintedCount++;
      project.mintedCount++;
      await project.save();
    } else {
      return NextResponse.json({ error: "Invalid project ERC type" }, { status: 400 });
    }

    // --- Create Transaction Record ---
    if (userAddress && txHash) {
      try {
        await Transaction.create({
          userID: project.creator, // Or pass actual user ID if available
          projectID: projectId,
          transactionAddress: txHash,
          status: "success",
          amount: 1 // 1 NFT per mint
        });
        console.log(`✅ Transaction recorded: ${txHash}`);
      } catch (txErr) {
        console.warn("⚠️ Failed to create transaction record:", txErr);
        // Don't fail the whole request if transaction logging fails
      }
    }

    console.log(`✅ Confirmed mint for project ${projectId}, new count: ${project.mintedCount}`);
    return NextResponse.json({ success: true, mintedCount: project.mintedCount }, { status: 200 });
  } catch (error: any) {
    console.error("❌ Confirm mint error:", error);
    return NextResponse.json({ error: error.message || "Confirm mint failed" }, { status: 500 });
  }
}
