export const uploadToIPFS = async (json: string) => {
  try {
    const response = await fetch("/api/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageBase64: Buffer.from(json).toString("base64"),
        fileName: "metadata.json"
      })
    });

    const data = await response.json();
    return process.env.NEXT_PUBLIC_PINATA_GATEWAY + data.ipfsHash;
  } catch (error) {
    console.error("❌ Uploading to IPFS failed:", error);
    throw new Error("Upload failed");
  }
};
