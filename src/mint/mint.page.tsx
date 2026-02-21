"use client";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { ethers } from "ethers";
import Header from "../components/header.component";

// Import contract ABIs
import ERC721GenerativeNFT from "@/nft-contract/artifacts/contracts/rmutlERC721GenNFT.sol/GenerativeNFT.json";
import ERC1155NFT from "@/nft-contract/artifacts/contracts/rmutlERC1155GenNFT.sol/CollectionNFT.json";
interface IErc1155AssetItem {
    url: string;
    supply: number;
    mintedCount: number;
}

interface ProjectDetails {
    _id: string;
    projectName: string;
    description: string;
    thumbnail: string;
    projectERC: "721" | "1155";
    projectSupply: number;
    mintedCount: number;
    contractAddress: string;
    mintTime?: Date;
    price?: number;
    assets: {
        top?: string[];
        mid?: string[];
        bottom?: string[];
        items?: IErc1155AssetItem[];
    };
}

interface Transaction {
    _id: string;
    transactionAddress: string;
    status: string;
    amount: number;
    createdAt: string;
}

// --- Preview Components ---
const GenerativePreview = ({
    layers,
    onRandomize
}: {
    layers: { top: string; mid: string; bottom: string };
    onRandomize: () => void;
}) => (
    <div className="w-full max-w-sm mx-auto bg-gray-200 rounded-lg flex flex-col justify-center items-center p-4">
        <div className="relative w-48 h-48">
            {layers.bottom && <Image src={layers.bottom} alt="Bottom layer" fill style={{ objectFit: "contain" }} />}
            {layers.mid && <Image src={layers.mid} alt="Mid layer" fill style={{ objectFit: "contain" }} />}
            {layers.top && <Image src={layers.top} alt="Top layer" fill style={{ objectFit: "contain" }} />}
        </div>
        <button
            onClick={onRandomize}
            className="mt-4 bg-gray-800 text-white py-2 px-4 rounded-md text-sm hover:bg-gray-700"
        >
            Randomize
        </button>
    </div>
);

const ERC1155Gallery = ({ items }: { items: IErc1155AssetItem[] }) => (
    <div className="w-full bg-gray-200 rounded-lg p-4">
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 max-h-80 overflow-y-auto">
            {items.map((item, index) => (
                <div key={index} className="relative aspect-square rounded-md overflow-hidden bg-white">
                    <Image src={item.url} alt={`Asset ${index + 1}`} fill style={{ objectFit: "contain" }} />
                </div>
            ))}
        </div>
    </div>
);

const MintPageContent = () => {
    const searchParams = useSearchParams();
    const contractAddress = searchParams.get("contractAddress");

    const [project, setProject] = useState<ProjectDetails | null>(null);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isMinting, setIsMinting] = useState(false);
    const [mintingStatus, setMintingStatus] = useState("");
    const [mintedTxHash, setMintedTxHash] = useState("");
    const [randomLayers, setRandomLayers] = useState({ top: "", mid: "", bottom: "" });
    const [forceSoldOut, setForceSoldOut] = useState(false);
    const [timeLeft, setTimeLeft] = useState<string | null>(null);

    const randomizeLayers = (p: ProjectDetails) => {
        if (p.projectERC !== "721" || !p.assets.top?.length || !p.assets.mid?.length || !p.assets.bottom?.length)
            return;
        const top = p.assets.top[Math.floor(Math.random() * p.assets.top.length)];
        const mid = p.assets.mid[Math.floor(Math.random() * p.assets.mid.length)];
        const bottom = p.assets.bottom[Math.floor(Math.random() * p.assets.bottom.length)];
        setRandomLayers({ top, mid, bottom });
    };

    useEffect(() => {
        if (!contractAddress) {
            setError("Contract address not found in URL.");
            setIsLoading(false);
            return;
        }

        const fetchProject = async () => {
            try {
                const response = await fetch(`/api/projects/by-contract/${contractAddress}`);
                if (!response.ok) {
                    const err = await response.json();
                    throw new Error(err.error || "Failed to fetch project details.");
                }
                const data: ProjectDetails = await response.json();
                setProject(data);
                if (data.projectERC === "721") {
                    randomizeLayers(data);
                }

                // Fetch transaction history
                const txResponse = await fetch(`/api/transactions?projectId=${data._id}&limit=10`);
                if (txResponse.ok) {
                    const txData = await txResponse.json();
                    setTransactions(txData);
                }
            } catch (err: any) {
                setError(err.message);
            } finally {
                setIsLoading(false);
            }
        };

        fetchProject();
    }, [contractAddress]);

    // Timer effect
    useEffect(() => {
        if (!project?.mintTime) return;

        const interval = setInterval(() => {
            const now = new Date().getTime();
            const mintTime = new Date(project.mintTime!).getTime();
            const diff = mintTime - now;

            if (diff <= 0) {
                setTimeLeft(null);
            } else {
                const days = Math.floor(diff / (1000 * 60 * 60 * 24));
                const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                setTimeLeft(`${days}d ${hours}h ${minutes}m`);
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [project?.mintTime]);

    const handleMint = async () => {
        if (!project || !window.ethereum) {
            setError("Project data or MetaMask not available.");
            return;
        }
        console.log("Starting minting process...");
        setIsMinting(true);
        setError(null);
        setMintedTxHash("");

        try {
            setMintingStatus("Step 1/3: Generating unique asset and uploading to IPFS...");
            const generateResponse = await fetch("/api/generateNFT", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ projectId: project._id })
            });

            const result = await generateResponse.json();
            if (!generateResponse.ok) {
                const msg = result.error || "Failed to generate NFT asset.";
                if (msg.toLowerCase().includes("sold out")) {
                    setForceSoldOut(true);
                    setProject((prev) => (prev ? { ...prev, mintedCount: prev.projectSupply } : prev));
                }
                setError(msg);
                setMintingStatus(msg);
                return;
            }
            const { metadataUrl, tokenId } = result;

            setMintingStatus("Step 2/3: Waiting for approval in MetaMask...");
            const provider = new ethers.BrowserProvider(window.ethereum);
            const signer = await provider.getSigner();
            const userAddress = await signer.getAddress();

            const abi = project.projectERC === "721" ? ERC721GenerativeNFT.abi : ERC1155NFT.abi;
            const contract = new ethers.Contract(project.contractAddress, abi, signer);

            setMintingStatus("Step 3/3: Sending transaction to blockchain...");
            const price = project.price || 0;
            const value = ethers.parseEther(price.toString());
            let tx;
            if (project.projectERC === "721") {
                tx = await contract.mintNFT(userAddress, metadataUrl, { value });
            } else {
                // ERC-1155: Mint first
                tx = await contract.mint(userAddress, tokenId, 1, "0x", { value });
                await tx.wait();

                // Then set URI
                setMintingStatus("Setting token metadata...");
                const setUriTx = await contract.setTokenURI(tokenId, metadataUrl);
                tx = setUriTx; // Use setURI tx for final receipt
            }

            const receipt = await tx.wait();
            setMintedTxHash(receipt.hash);
            setMintingStatus("Finalizing transaction...");

            // Confirm mint in DB (only after blockchain tx succeeds)
            const confirmRes = await fetch("/api/confirmMint", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    projectId: project._id,
                    tokenId,
                    userAddress,
                    txHash: receipt.hash
                })
            });

            if (!confirmRes.ok) {
                const confirmError = await confirmRes.json();
                console.warn("⚠️ Confirm mint failed:", confirmError);
                // Continue anyway - blockchain tx succeeded
            } else {
                const confirmData = await confirmRes.json();
                console.log("✅ Mint confirmed in DB, new count:", confirmData.mintedCount);
            }

            setMintingStatus("Success! Your NFT has been minted.");

            // Refresh transaction history
            if (project._id) {
                const txResponse = await fetch(`/api/transactions?projectId=${project._id}&limit=10`);
                if (txResponse.ok) {
                    const txData = await txResponse.json();
                    setTransactions(txData);
                }
            }

            // Update local state to reflect new mint so the UI disables when sold out
            setProject((prev) => {
                if (!prev) return prev;
                const nextMinted = prev.mintedCount + 1;

                if (prev.projectERC === "1155" && tokenId !== undefined && prev.assets?.items) {
                    const nextItems = prev.assets.items.map((item, idx) =>
                        idx === tokenId ? { ...item, mintedCount: item.mintedCount + 1 } : item
                    );
                    return {
                        ...prev,
                        mintedCount: nextMinted,
                        assets: { ...prev.assets, items: nextItems }
                    };
                }

                return {
                    ...prev,
                    mintedCount: nextMinted
                };
            });
        } catch (err: any) {
            console.error("❌ Minting error:", err);

            // Parse error to user-friendly message
            let userMessage = "Transaction failed. Please try again.";

            if (err.code === "ACTION_REJECTED" || err.code === 4001) {
                userMessage = "Transaction cancelled by user.";
            } else if (err.code === "INSUFFICIENT_FUNDS") {
                userMessage = "Insufficient funds to complete the transaction.";
            } else if (err.message?.includes("user rejected")) {
                userMessage = "Transaction rejected in wallet.";
            } else if (err.reason) {
                // Use contract revert reason if available
                userMessage = `Transaction failed: ${err.reason}`;
            } else if (err.message?.includes("network") || err.code === "NETWORK_ERROR") {
                userMessage = "Network error. Please check your connection.";
            }

            setError(userMessage);
            setMintingStatus("Minting failed.");
        } finally {
            setIsMinting(false);
        }
    };

    if (isLoading) return <p className="text-center mt-10">Loading project...</p>;
    if (error && !project) return <p className="text-center text-red-500 mt-10">Error: {error}</p>;
    if (!project) return <p className="text-center mt-10">Project not found.</p>;

    const isSoldOut = forceSoldOut || project.mintedCount >= project.projectSupply;

    return (
        <div className=" py-12">
            <div className="w-full max-w-4xl mx-auto flex flex-col md:flex-row bg-white rounded-lg ">
                <div className="md:w-1/2 relative h-80 md:h-auto">
                    <Image
                        src={project.thumbnail}
                        alt={`${project.projectName} thumbnail`}
                        fill
                        style={{ objectFit: "cover" }}
                    />
                </div>
                <div className="md:w-1/2 p-8 flex flex-col justify-between">
                    <div>
                        <h1 className="text-4xl font-bold text-mainGreen">{project.projectName}</h1>
                        <p className="text-gray-600 mt-2">{project.description}</p>
                        <div className="mt-4 text-sm text-gray-500">
                            <p>
                                Contract:{" "}
                                <a
                                    href={`https://amoy.polygonscan.com/address/${project.contractAddress}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:underline truncate"
                                >
                                    {project.contractAddress}
                                </a>
                            </p>
                            <p className="mt-1">
                                Standard: <span className="font-semibold">{project.projectERC}</span>
                            </p>
                        </div>
                    </div>

                    <div className="mt-6">
                        <div className="flex justify-between items-center font-mono text-lg">
                            <span>Price</span>
                            <span>{project.price || 0} MATIC</span>
                        </div>
                        <div className="flex justify-between items-center font-mono text-lg mt-2">
                            <span>Supply</span>
                            <span>
                                {project.mintedCount} / {project.projectSupply}
                            </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5 mt-1">
                            <div
                                className="bg-mainGreen h-2.5 rounded-full"
                                style={{ width: `${(project.mintedCount / project.projectSupply) * 100}%` }}
                            ></div>
                        </div>

                        <button
                            onClick={handleMint}
                            disabled={isMinting || isSoldOut || !!timeLeft}
                            className="w-full mt-6 py-3 px-6 bg-mainGreen text-black font-bold text-lg rounded-lg shadow-md hover:bg-green-400 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-300"
                        >
                            {isSoldOut
                                ? "Sold Out"
                                : timeLeft
                                  ? `Mint starts in ${timeLeft}`
                                  : isMinting
                                    ? "Minting..."
                                    : "Mint Now"}
                        </button>

                        {mintingStatus && (
                            <div className="mt-4 text-center">
                                <p className={`font-semibold ${error ? "text-red-500" : "text-blue-600"}`}>
                                    {mintingStatus}
                                </p>
                                {mintedTxHash && (
                                    <a
                                        href={`https://amoy.polygonscan.com/tx/${mintedTxHash}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-sm text-green-600 hover:underline break-all"
                                    >
                                        View Transaction
                                    </a>
                                )}
                                {error && <p className="text-sm text-red-600 mt-1">{error}</p>}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* NFT Previews Section */}
            <div className="w-full max-w-4xl mx-auto mt-8 bg-white rounded-lg border-2 border-mainGreen p-6">
                <h2 className="text-2xl font-bold text-center mb-4">NFT Preview</h2>
                {project.projectERC === "721" ? (
                    <GenerativePreview layers={randomLayers} onRandomize={() => randomizeLayers(project)} />
                ) : (
                    <ERC1155Gallery items={project.assets?.items || []} />
                )}
            </div>

            {/* Transaction History Section */}
            {transactions.length > 0 && (
                <div className="w-full max-w-4xl mx-auto mt-8 bg-white rounded-lg border-2 border-gray-300 p-6">
                    <h2 className="text-2xl font-bold text-center mb-4">Recent Mints</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-100 border-b">
                                <tr>
                                    <th className="px-4 py-2 text-left">Transaction Hash</th>
                                    <th className="px-4 py-2 text-left">Time</th>
                                    <th className="px-4 py-2 text-center">Amount</th>
                                    <th className="px-4 py-2 text-center">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.map((tx) => (
                                    <tr key={tx._id} className="border-b hover:bg-gray-50">
                                        <td className="px-4 py-2">
                                            <a
                                                href={`https://amoy.polygonscan.com/tx/${tx.transactionAddress}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-blue-600 hover:underline truncate max-w-xs block"
                                            >
                                                {tx.transactionAddress.substring(0, 16)}...
                                            </a>
                                        </td>
                                        <td className="px-4 py-2 text-gray-600">
                                            {new Date(tx.createdAt).toLocaleString("th-TH", {
                                                timeZone: "Asia/Bangkok",
                                                month: "short",
                                                day: "numeric",
                                                hour: "2-digit",
                                                minute: "2-digit"
                                            })}
                                        </td>
                                        <td className="px-4 py-2 text-center font-semibold">{tx.amount}</td>
                                        <td className="px-4 py-2 text-center">
                                            <span
                                                className={`px-2 py-1 rounded-full text-xs ${
                                                    tx.status === "success"
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-red-100 text-red-700"
                                                }`}
                                            >
                                                {tx.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default function Mint() {
    return (
        <Suspense fallback={<p className="text-center mt-10">Loading...</p>}>
            <Header headerName="" />
            <MintPageContent />
        </Suspense>
    );
}
