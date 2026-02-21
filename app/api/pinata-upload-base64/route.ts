import { NextResponse } from "next/server";
import { pinata } from "@/utils/config"; // Assuming this is the correct path to your Pinata config

export async function POST(request: Request) {
  try {
    const { base64Image, fileName, projectFolder } = await request.json();

    if (!base64Image) {
      return NextResponse.json({ error: "No base64Image provided" }, { status: 400 });
    }

    // Extract MIME type and data from data URI
    const mimeMatch = base64Image.match(/^data:(image\/[\w+]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : "image/png"; // Default to PNG if not found
    const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, "");

    if (!base64Data) {
      return NextResponse.json({ error: "Invalid base64 format" }, { status: 400 });
    }

    console.log("📤 Uploading to Pinata:", {
      fileName,
      projectFolder,
      mimeType,
      base64Length: base64Data.length
    });

    const buffer = Buffer.from(base64Data, "base64");
    // Add timestamp and random string for uniqueness
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 8);
    const defaultFileName = fileName || `image-${timestamp}-${randomId}`;

    // Create File with correct MIME type
    const blob = new Blob([buffer], { type: mimeType });
    const fileToUpload = new File([blob], defaultFileName, { type: mimeType });

    // Add folder structure via keyvalues if projectFolder is provided
    const uploadOptions: any = {};
    if (projectFolder) {
      uploadOptions.keyvalues = {
        project: projectFolder,
        uploadedAt: new Date().toISOString()
      };
    }

    const uploadData = await pinata.upload.file(fileToUpload, uploadOptions);
    const url = await pinata.gateways.convert(uploadData.IpfsHash);

    console.log("✅ Pinata upload successful:", { url, hash: uploadData.IpfsHash });

    return NextResponse.json({ url, ipfsHash: uploadData.IpfsHash });
  } catch (error: any) {
    console.error("❌ Base64 upload error:", error);
    return NextResponse.json(
      { error: error.message || "Base64 upload failed" },
      { status: 500 }
    );
  }
}
