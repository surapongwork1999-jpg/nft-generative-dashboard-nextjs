import { NextResponse } from "next/server";
import sharp from "sharp";
import dbConnect from "@/utils/dbConnect";
import Project, { IProject } from "@/models/Project";

// Helper function to upload a buffer to Pinata
const uploadBufferToPinata = async (buffer: Buffer, fileName: string): Promise<string> => {
    if (!process.env.PINATA_JWT) throw new Error("Missing Pinata JWT");

    const formData = new FormData();
    formData.append("file", new Blob([new Uint8Array(buffer)]), fileName);

    const response = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.PINATA_JWT}` },
        body: formData,
    });

    if (!response.ok) throw new Error(`Pinata API responded with status ${response.status}`);
    const result = await response.json();
    if (!result.IpfsHash) throw new Error("Pinata upload failed: No IpfsHash returned");

    return `ipfs://${result.IpfsHash}`;
};

// Helper function to upload JSON metadata to Pinata
const uploadMetadataToPinata = async (metadata: object, fileName: string): Promise<string> => {
    const metadataBuffer = Buffer.from(JSON.stringify(metadata));
    return uploadBufferToPinata(metadataBuffer, fileName);
};


// --- Main API Route ---
export async function POST(req: Request) {
    try {
        await dbConnect();
        const { projectId } = await req.json();

        if (!projectId) {
            return NextResponse.json({ error: "Project ID is required" }, { status: 400 });
        }

        const project = await Project.findById(projectId);

        if (!project) {
            return NextResponse.json({ error: "Project not found" }, { status: 404 });
        }
        if (!project.launched || !project.contractAddress) {
            return NextResponse.json({ error: "Project has not been launched yet" }, { status: 400 });
        }
        if (project.mintedCount >= (project.projectSupply || 0)) {
            return NextResponse.json({ error: "Sold out!" }, { status: 400 });
        }

        let metadataUrl: string;
        let tokenId: number | undefined = undefined;

        // --- ERC-721 Logic ---
        if (project.projectERC === '721') {
            const { top, mid, bottom } = project.assets;
            if (!top?.length || !mid?.length || !bottom?.length) {
                throw new Error("Project is missing asset layers for generation.");
            }

            const maxCombinations = top.length * mid.length * bottom.length;
            if (project.mintedCombinations.length >= maxCombinations) {
                return NextResponse.json({ error: "All unique combinations have been minted!" }, { status: 400 });
            }

            let topIndex, midIndex, bottomIndex, combinationKey;
            let isUnique = false;
            let attempts = 0;

            // Loop to find a unique combination
            while (!isUnique && attempts < 100) { // Safety break after 100 tries
                topIndex = Math.floor(Math.random() * top.length);
                midIndex = Math.floor(Math.random() * mid.length);
                bottomIndex = Math.floor(Math.random() * bottom.length);
                combinationKey = `${topIndex}-${midIndex}-${bottomIndex}`;

                if (!project.mintedCombinations.includes(combinationKey)) {
                    isUnique = true;
                }
                attempts++;
            }

            if (!isUnique) {
                throw new Error("Could not find a unique combination to mint. Please try again.");
            }

            // Generate image
            const topBuffer = Buffer.from(top[topIndex!].split(',')[1], 'base64');
            const midBuffer = Buffer.from(mid[midIndex!].split(',')[1], 'base64');
            const bottomBuffer = Buffer.from(bottom[bottomIndex!].split(',')[1], 'base64');

            const nftImageBuffer = await sharp(bottomBuffer)
                .composite([{ input: midBuffer }, { input: topBuffer }])
                .png()
                .toBuffer();

            const timestamp = Date.now();
            const randomId = Math.random().toString(36).substring(2, 8);
            const uniqueFileName = `${project._id}-nft-${project.mintedCount + 1}-${timestamp}-${randomId}.png`;
            const imageUrl = await uploadBufferToPinata(nftImageBuffer, uniqueFileName);

            // Create and upload metadata
            const metadata = {
                name: `${project.projectName} #${project.mintedCount + 1}`,
                description: project.description,
                image: imageUrl,
                attributes: [
                    { trait_type: "Top", value: `Top ${topIndex! + 1}` },
                    { trait_type: "Mid", value: `Mid ${midIndex! + 1}` },
                    { trait_type: "Bottom", value: `Bottom ${bottomIndex! + 1}` },
                ],
            };
            const uniqueMetaFileName = `${project._id}-metadata-${project.mintedCount + 1}-${timestamp}-${randomId}.json`;
            metadataUrl = await uploadMetadataToPinata(metadata, uniqueMetaFileName);

            // DO NOT update project in DB yet - let client confirm after blockchain tx
            // Return necessary info for client to mint on-chain
            // (DB will be updated in separate confirmMint API)

            // --- ERC-1155 Logic ---
        } else if (project.projectERC === '1155') {
            console.log("🔍 ERC-1155 Debug - project.assets.items:", JSON.stringify(project.assets.items, null, 2));

            if (!project.assets.items || project.assets.items.length === 0) {
                return NextResponse.json({ error: "No assets configured for this project" }, { status: 400 });
            }

            const availableAssets = project.assets.items
                .map((item, index) => {
                    const mintedCount = typeof item.mintedCount === 'number' ? item.mintedCount : 0;
                    const supply = typeof item.supply === 'number' ? item.supply : 0;
                    console.log(`  Item ${index}: mintedCount=${mintedCount}, supply=${supply}, available=${mintedCount < supply}`);
                    return {
                        url: item.url,
                        supply: supply,
                        mintedCount: mintedCount,
                        originalIndex: index
                    };
                })
                .filter(item => item.mintedCount < item.supply);

            console.log("✅ Available assets count:", availableAssets.length);

            if (availableAssets.length === 0) {
                return NextResponse.json({ error: "Sold out!" }, { status: 400 });
            }

            // Randomly select one of the available assets
            const selectedAsset = availableAssets[Math.floor(Math.random() * availableAssets.length)];
            tokenId = selectedAsset.originalIndex;

            const imageBuffer = Buffer.from(selectedAsset.url.split(',')[1], 'base64');
            const timestamp = Date.now();
            const randomId = Math.random().toString(36).substring(2, 8);
            const uniqueAssetFileName = `${project._id}-asset-${tokenId}-${timestamp}-${randomId}.png`;
            const imageUrl = await uploadBufferToPinata(imageBuffer, uniqueAssetFileName);

            const metadata = {
                name: `${project.projectName} - Item #${tokenId + 1}`,
                description: project.description,
                image: imageUrl,
            };
            const uniqueMetaFileName = `${project._id}-metadata-${tokenId}-${timestamp}-${randomId}.json`;
            metadataUrl = await uploadMetadataToPinata(metadata, uniqueMetaFileName);

            // DO NOT update project in DB yet - let client confirm after blockchain tx
            // (DB will be updated in separate confirmMint API)

            // Return maxSupply so client can set it on-chain if needed
            const maxSupply = selectedAsset.supply;

        } else {
            throw new Error("Invalid project ERC type");
        }

        // For ERC-1155, include maxSupply info
        const response: any = { metadataUrl, tokenId };
        if (project.projectERC === '1155' && tokenId !== undefined) {
            response.maxSupply = project.assets.items![tokenId].supply;
        }

        return NextResponse.json(response, { status: 200 });

    } catch (error: any) {
        console.error("❌ Generate NFT Error:", error);
        return NextResponse.json({ error: error.message || "An unknown error occurred" }, { status: 500 });
    }
}