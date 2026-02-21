"use client";
import { useEffect, useState } from "react";
import { ethers } from "ethers";
import Image from "next/image";
import Header from "@/src/components/header.component";

import ERC721GenerativeNFT from "@/nft-contract/artifacts/contracts/rmutlERC721GenNFT.sol/GenerativeNFT.json";
import ERC1155NFT from "@/nft-contract/artifacts/contracts/rmutlERC1155GenNFT.sol/CollectionNFT.json";

const PINATA_GATEWAY = process.env.NEXT_PUBLIC_PINATA_GATEWAY || "https://gateway.pinata.cloud";

interface NFTMetadata {
    name: string;
    description: string;
    image: string;
    attributes?: any[];
}

interface NFTItem {
    tokenId: string;
    contractAddress: string;
    projectName: string;
    projectERC: "721" | "1155";
    metadata: NFTMetadata | null;
    amount?: number; // For ERC-1155
}

export default function CollectionPage() {
    const [nfts, setNfts] = useState<NFTItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchUserNFTs();
    }, []);

    const fetchUserNFTs = async () => {
        try {
            if (!window.ethereum) {
                throw new Error("Please connect your wallet");
            }

            const accounts = await window.ethereum.request({ method: "eth_accounts" });
            if (accounts.length === 0) {
                throw new Error("No wallet connected");
            }
            const userAddress = accounts[0];

            // Fetch user's minted transactions to get token IDs
            const txRes = await fetch(`/api/transactions?limit=1000`);
            const transactions = txRes.ok ? await txRes.json() : [];

            // Fetch user's projects
            const projectsRes = await fetch(`/api/projects?walletAddress=${userAddress}`);
            if (!projectsRes.ok) throw new Error("Failed to fetch projects");
            const projects = await projectsRes.json();

            // Filter launched projects
            const launchedProjects = projects.filter((p: any) => p.launched && p.contractAddress);

            const provider = new ethers.BrowserProvider(window.ethereum);
            const allNFTs: NFTItem[] = [];

            // Fetch NFTs from each project
            for (const project of launchedProjects) {
                try {
                    if (project.projectERC === "721") {
                        const contract = new ethers.Contract(
                            project.contractAddress,
                            ERC721GenerativeNFT.abi,
                            provider
                        );

                        // Get total supply and check each token
                        const totalSupply = await contract.totalSupply();
                        const totalSupplyNum = Number(totalSupply);

                        for (let tokenId = 0; tokenId < totalSupplyNum; tokenId++) {
                            try {
                                const owner = await contract.ownerOf(tokenId);

                                if (owner.toLowerCase() === userAddress.toLowerCase()) {
                                    const tokenURI = await contract.tokenURI(tokenId);
                                    const metadata = await fetchMetadata(tokenURI);

                                    allNFTs.push({
                                        tokenId: tokenId.toString(),
                                        contractAddress: project.contractAddress,
                                        projectName: project.projectName,
                                        projectERC: "721",
                                        metadata
                                    });
                                }
                            } catch (err) {
                                console.warn(`Failed to fetch ERC721 token ${tokenId}:`, err);
                            }
                        }
                    } else if (project.projectERC === "1155") {
                        const contract = new ethers.Contract(project.contractAddress, ERC1155NFT.abi, provider);

                        // Check balance for each token ID in the project
                        if (project.assets?.items) {
                            for (let tokenId = 0; tokenId < project.assets.items.length; tokenId++) {
                                try {
                                    const balance = await contract.balanceOf(userAddress, tokenId);
                                    const balanceNum = Number(balance);

                                    if (balanceNum > 0) {
                                        const uri = await contract.uri(tokenId);
                                        const metadata = await fetchMetadata(uri);

                                        allNFTs.push({
                                            tokenId: tokenId.toString(),
                                            contractAddress: project.contractAddress,
                                            projectName: project.projectName,
                                            projectERC: "1155",
                                            metadata,
                                            amount: balanceNum
                                        });
                                    }
                                } catch (err) {
                                    console.warn(`Failed to fetch ERC1155 token ${tokenId}:`, err);
                                }
                            }
                        }
                    }
                } catch (err) {
                    console.error(`Failed to fetch NFTs from ${project.projectName}:`, err);
                }
            }

            setNfts(allNFTs);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchMetadata = async (uri: string): Promise<NFTMetadata | null> => {
        try {
            // Convert ipfs:// to https gateway using environment variable
            let url = uri;
            if (uri.startsWith("ipfs://")) {
                url = uri.replace("ipfs://", `${PINATA_GATEWAY}/ipfs/`);
            }

            const response = await fetch(url, {
                cache: "no-store",
                headers: {
                    Accept: "application/json"
                }
            });
            if (!response.ok) return null;
            const metadata = await response.json();

            // Convert image IPFS URL to gateway
            if (metadata.image?.startsWith("ipfs://")) {
                metadata.image = metadata.image.replace("ipfs://", `${PINATA_GATEWAY}/ipfs/`);
            }

            return metadata;
        } catch (err) {
            console.error("Failed to fetch metadata:", err);
            return null;
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-white">
                <Header headerName="My Collection" />
                <div className="flex justify-center items-center h-96">
                    <p className="text-xl text-gray-600">Loading your NFTs...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-white">
                <Header headerName="My Collection" />
                <div className="flex justify-center items-center h-96">
                    <p className="text-xl text-red-500">Error: {error}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white">
            <Header headerName="My Collection" />
            <main className="p-6 max-w-7xl mx-auto">
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-mainGreen mb-2">My NFT Collection</h1>
                    <p className="text-gray-600">
                        {nfts.length} NFT{nfts.length !== 1 ? "s" : ""} in your wallet
                    </p>
                </div>

                {nfts.length === 0 ? (
                    <div className="text-center py-20">
                        <p className="text-xl text-gray-500 mb-4">You don't have any NFTs yet</p>
                        <a href="/market" className="text-mainGreen hover:underline">
                            Go to Market to mint some NFTs
                        </a>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        {nfts.map((nft, index) => (
                            <div
                                key={`${nft.contractAddress}-${nft.tokenId}-${index}`}
                                className="border-2 border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow"
                            >
                                <div className="relative w-full h-64 bg-gray-100">
                                    {nft.metadata?.image ? (
                                        <img
                                            src={nft.metadata.image}
                                            alt={nft.metadata.name || `NFT #${nft.tokenId}`}
                                            className="w-full h-full object-contain p-2"
                                            onError={(e) => {
                                                const parent = e.currentTarget.parentElement;
                                                if (parent) {
                                                    parent.innerHTML =
                                                        '<div class="flex flex-col items-center justify-center h-full"><p class="text-gray-400">Image unavailable</p><p class="text-xs text-gray-300 mt-1">IPFS loading failed</p></div>';
                                                }
                                            }}
                                        />
                                    ) : (
                                        <div className="flex items-center justify-center h-full">
                                            <p className="text-gray-400">No image</p>
                                        </div>
                                    )}
                                </div>
                                <div className="p-4">
                                    <h3 className="font-bold text-lg text-mainGreen truncate">
                                        {nft.metadata?.name || `Token #${nft.tokenId}`}
                                    </h3>
                                    <p className="text-sm text-gray-600 mb-2">{nft.projectName}</p>
                                    <div className="flex justify-between items-center text-xs text-gray-500">
                                        <span>
                                            {nft.projectERC === "721" ? "ERC-721" : "ERC-1155"}
                                            {nft.amount && nft.amount > 1 && ` × ${nft.amount}`}
                                        </span>
                                        <span>#{nft.tokenId}</span>
                                    </div>
                                    <a
                                        href={`https://amoy.polygonscan.com/token/${nft.contractAddress}?a=${nft.tokenId}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="mt-3 block text-center text-sm text-blue-600 hover:underline"
                                    >
                                        View on Explorer
                                    </a>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
