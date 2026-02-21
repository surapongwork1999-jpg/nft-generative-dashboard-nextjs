import { NextResponse } from "next/server";
import { ethers } from "ethers";
import fs from "fs/promises";
import path from "path";

// Define a type for the contract artifacts
interface ContractArtifact {
  abi: any[];
  bytecode: {
    object: string;
  };
}

async function getContractArtifact(contractName: string): Promise<ContractArtifact> {
  const filePath = path.join(process.cwd(), "nft-contract", "artifacts", "contracts", `${contractName}.sol`, `${contractName}.json`);
  const fileContent = await fs.readFile(filePath, "utf-8");
  return JSON.parse(fileContent);
}

export async function POST(request: Request) {
  try {
    // IMPORTANT: Receiving a private key in a request is EXTREMELY DANGEROUS
    // and should NOT be used in production. This is for demonstration purposes only.
    // The private key should be handled entirely on the client-side (e.g., with MetaMask).
    const { contractType, constructorArgs, privateKey } = await request.json();

    if (!privateKey || !contractType || !constructorArgs) {
      throw new Error("Missing required parameters: privateKey, contractType, constructorArgs");
    }

    // Using the public Amoy RPC URL.
    const rpcUrl = "https://rpc-amoy.polygon.technology/";
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const signer = new ethers.Wallet(privateKey, provider);

    // Use the specific contractType string to get the correct artifact
    const validContracts = ["MyERC721SimpleNFT", "MyERC721GenerativeNFT", "MyERC1155NFT"];
    if (!validContracts.includes(contractType)) {
        return NextResponse.json({ error: "Invalid contract type specified" }, { status: 400 });
    }

    const artifact = await getContractArtifact(contractType);

    const contractFactory = new ethers.ContractFactory(artifact.abi, artifact.bytecode.object, signer);
    
    const deployedContract = await contractFactory.deploy(...constructorArgs);
    await deployedContract.waitForDeployment();
    const contractAddress = await deployedContract.getAddress();

    return NextResponse.json({ contractAddress });
  } catch (error: any) {
    console.error("Contract deployment failed:", error);
    return NextResponse.json({ error: error.message || "Contract deployment failed" }, { status: 500 });
  }
}