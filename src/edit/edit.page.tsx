"use client";
import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "../components/header.component";
import Image from "next/image";
import { ethers } from "ethers";
// IMPORTANT: Ensure these artifact JSON files are accessible in your Next.js build.
// You might need to adjust next.config.mjs or copy these files to a public/src directory.
import GenerativeNFTArtifact from "@/nft-contract/artifacts/contracts/rmutlERC721GenNFT.sol/GenerativeNFT.json";
import ERC1155NFTArtifact from "@/nft-contract/artifacts/contracts/rmutlERC1155GenNFT.sol/CollectionNFT.json";

// --- TIMEZONE HELPER FUNCTIONS ---
// Convert date to Thailand timezone (GMT+7) for datetime-local input
const toThailandTime = (dateString: string | undefined): string => {
    if (!dateString) return "";
    const date = new Date(dateString);
    // Add 7 hours for Thailand timezone
    const thailandDate = new Date(date.getTime() + 7 * 60 * 60 * 1000);
    // Format for datetime-local input: YYYY-MM-DDTHH:mm
    return thailandDate.toISOString().slice(0, 16);
};

// Convert datetime-local value back to UTC for storage
const fromThailandTime = (localTimeString: string | undefined): string => {
    if (!localTimeString) return "";
    const date = new Date(localTimeString);
    // Subtract 7 hours to convert from Thailand time to UTC
    const utcDate = new Date(date.getTime() - 7 * 60 * 60 * 1000);
    return utcDate.toISOString();
};

// --- TYPE DEFINITIONS ---
type ImageFile = File | string; // string will now represent Base64
type Erc1155Asset = { image: ImageFile; supply: number };

interface ProjectFormData {
    _id: string;
    projectName: string;
    description: string;
    nftName: string;
    nftSymbol: string;
    projectERC: "721" | "1155";
    projectSupply: number;
    twitter: string;
    discord: string;
    telegram: string;
    mintTime: string;
    thumbnail: string; // Will be Base64 string
    assets: any; // Will contain Base64 strings
    launched: boolean; // New field
    contractAddress?: string; // New field
    price: number;
    paymentReceiver: string;
}

// --- CONFIRMATION MODAL COMPONENT ---
const ConfirmationModal = ({ isOpen, onCancel, onConfirm, title, children }: any) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md mx-4">
                <h3 className="text-xl font-semibold mb-4">{title}</h3>
                <div className="text-gray-600 mb-6">{children}</div>
                <div className="flex justify-end gap-4">
                    <button
                        onClick={onCancel}
                        className="py-2 px-4 rounded-md text-gray-700 bg-gray-200 hover:bg-gray-300"
                    >
                        Cancel
                    </button>
                    <button onClick={onConfirm} className="py-2 px-4 rounded-md text-white bg-red-600 hover:bg-red-700">
                        Confirm
                    </button>
                </div>
            </div>
        </div>
    );
};

const EditProjectForm = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const projectId = searchParams.get("id");
    const maxImages = 10;

    // --- STATE MANAGEMENT ---
    const [formData, setFormData] = useState<Partial<ProjectFormData>>({ projectERC: "721" });
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
    const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);

    // UI state for assets
    const [topLayoutImages, setTopLayoutImages] = useState<ImageFile[]>([]);
    const [midLayoutImages, setMidLayoutImages] = useState<ImageFile[]>([]);
    const [bottomLayoutImages, setBottomLayoutImages] = useState<ImageFile[]>([]);
    const [erc1155Assets, setErc1155Assets] = useState<Erc1155Asset[]>([]);

    // Modal state for ERC type change
    const [isErcModalOpen, setIsErcModalOpen] = useState(false);
    const [targetErc, setTargetErc] = useState<"721" | "1155" | null>(null);

    // Modal state for Delete Project
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    // State for Launch Project
    const [isLaunchModalOpen, setIsLaunchModalOpen] = useState(false);
    const [isLaunching, setIsLaunching] = useState(false);

    // --- DATA FETCHING & CALCULATIONS ---
    useEffect(() => {
        if (!projectId) {
            setError("Project ID is missing.");
            setIsLoading(false);
            return;
        }
        const fetchProjectData = async () => {
            try {
                const response = await fetch(`/api/projects/${projectId}`);
                if (!response.ok) throw new Error("Failed to fetch project data.");
                const data: ProjectFormData = await response.json();

                // Convert UTC time to Thailand timezone for display
                const thailandMintTime = toThailandTime(data.mintTime);

                setFormData({ ...data, mintTime: thailandMintTime });
                if (data.thumbnail) setThumbnailPreview(data.thumbnail);

                // Populate UI state from the 'assets' field
                if (data.projectERC === "721" && data.assets) {
                    setTopLayoutImages(data.assets.top || []);
                    setMidLayoutImages(data.assets.mid || []);
                    setBottomLayoutImages(data.assets.bottom || []);
                } else if (data.projectERC === "1155" && data.assets && data.assets.items) {
                    setErc1155Assets(data.assets.items.map((a: any) => ({ image: a.url, supply: a.supply })));
                }
            } catch (err: any) {
                setError(err.message);
            } finally {
                setIsLoading(false);
            }
        };
        fetchProjectData();
    }, [projectId]);

    // Effect to auto-calculate total supply for ERC-1155
    useEffect(() => {
        if (formData.projectERC === "1155") {
            const total = erc1155Assets.reduce((sum, asset) => sum + (asset.supply || 0), 0);
            setFormData((prev) => ({ ...prev, projectSupply: total }));
        }
    }, [erc1155Assets, formData.projectERC]);

    // Calculate max supply for ERC-721
    const maxSupply721 =
        (topLayoutImages.length || 1) * (midLayoutImages.length || 1) * (bottomLayoutImages.length || 1);

    // --- HANDLERS ---
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setThumbnailFile(file);
            const reader = new FileReader();
            reader.onloadend = () => setThumbnailPreview(reader.result as string);
            reader.readAsDataURL(file);
        }
    };

    const handleErcTypeChange = (newErc: "721" | "1155") => {
        if (newErc === formData.projectERC) return;
        const assetsExist =
            (formData.projectERC === "721" &&
                (topLayoutImages.length > 0 || midLayoutImages.length > 0 || bottomLayoutImages.length > 0)) ||
            (formData.projectERC === "1155" && erc1155Assets.length > 0);
        if (assetsExist) {
            setTargetErc(newErc);
            setIsErcModalOpen(true);
        } else {
            setFormData((prev) => ({ ...prev, projectERC: newErc }));
        }
    };

    const confirmErcChange = () => {
        if (targetErc) {
            if (targetErc === "1155") {
                setTopLayoutImages([]);
                setMidLayoutImages([]);
                setBottomLayoutImages([]);
            } else {
                setErc1155Assets([]);
            }
            setFormData((prev) => ({ ...prev, projectERC: targetErc }));
        }
        setIsErcModalOpen(false);
        setTargetErc(null);
    };

    const handleDeleteClick = () => {
        setIsDeleteModalOpen(true);
    };

    const confirmDeleteProject = async () => {
        setIsDeleteModalOpen(false);
        if (!projectId) {
            setError("Project ID is missing for deletion.");
            return;
        }

        try {
            const response = await fetch(`/api/projects/${projectId}`, {
                method: "DELETE"
            });

            if (!response.ok) {
                const result = await response.json();
                throw new Error(result.message || "Failed to delete project.");
            }

            alert("Project deleted successfully!");
            router.push("/dashboard"); // Redirect to dashboard after deletion
        } catch (err: any) {
            setError(err.message);
            console.error(err);
        }
    };

    const handleLaunchClick = () => {
        setIsLaunchModalOpen(true);
    };

    const confirmLaunchProject = async () => {
        setIsLaunchModalOpen(false);
        setIsLaunching(true);
        setError(null);

        if (!projectId) {
            setError("Project ID is missing for launch.");
            setIsLaunching(false);
            return;
        }

        try {
            // 0. Save project data first before launching
            console.log("💾 Saving project data before launch...");
            let thumbnailUrl = formData.thumbnail;
            if (thumbnailFile) thumbnailUrl = await convertImageToBase64(thumbnailFile);

            // Convert Thailand time back to UTC for storage
            const utcMintTime = formData.mintTime ? fromThailandTime(formData.mintTime) : undefined;

            const savePayload: Partial<ProjectFormData> = {
                ...formData,
                thumbnail: thumbnailUrl,
                mintTime: utcMintTime
            };

            if (formData.projectERC === "721") {
                savePayload.assets = {
                    top: await Promise.all(topLayoutImages.map(convertImageToBase64)),
                    mid: await Promise.all(midLayoutImages.map(convertImageToBase64)),
                    bottom: await Promise.all(bottomLayoutImages.map(convertImageToBase64))
                };
            } else {
                savePayload.assets = {
                    items: await Promise.all(
                        erc1155Assets.map(async (asset) => ({
                            url: await convertImageToBase64(asset.image),
                            supply: asset.supply
                        }))
                    )
                };
            }

            const saveRes = await fetch(`/api/projects/${projectId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(savePayload)
            });

            if (!saveRes.ok) {
                const saveError = await saveRes.json();
                throw new Error(saveError.message || "Failed to save project data before launch.");
            }
            console.log("✅ Project data saved successfully");

            // 1. Deploy Smart Contract (Client-side via MetaMask)
            if (!window.ethereum) {
                throw new Error("MetaMask or other Ethereum wallet not detected. Please install one.");
            }

            const provider = new ethers.BrowserProvider(window.ethereum);
            const signer = await provider.getSigner(); // This will prompt MetaMask if not connected

            const initialOwner = await signer.getAddress(); // Get the user's connected wallet address

            let artifact;
            // This UI is designed for Generative ERC721s (with layered assets).
            // It does not currently have a path to deploy a Simple ERC721.
            if (formData.projectERC === "721") {
                artifact = GenerativeNFTArtifact;
            } else if (formData.projectERC === "1155") {
                artifact = ERC1155NFTArtifact; // Corrected: Use the imported ERC1155 artifact
            } else {
                throw new Error("Invalid contract type selected.");
            }

            // --- Prepare constructor arguments to match current contract constructors ---
            // Defaults for royalty: 5% (500 bps) paid to initialOwner
            const defaultRoyaltyBps = 500;
            const royaltyReceiver = initialOwner;
            const paymentReceiver = (formData.paymentReceiver || "").trim() || initialOwner;

            let constructorArgs: any[] = [];
            if (formData.projectERC === "721") {
                // GenerativeNFT(address initialOwner, string name_, string symbol_, uint256 _maxSupply, uint256 _royaltyPercentage, address _royaltyReceiver)
                const maxSupply =
                    formData.projectSupply && formData.projectSupply > 0 ? formData.projectSupply : maxSupply721;
                if (!maxSupply || maxSupply <= 0) {
                    throw new Error("Invalid max supply for ERC-721. Please set Total Supply.");
                }
                const nftName = (formData.nftName || formData.projectName || "GenerativeNFT").trim();
                const deriveSymbol = (name: string) => {
                    const cleaned = name.toUpperCase().replace(/[^A-Z0-9]/g, "");
                    if (cleaned.length >= 3) return cleaned.slice(0, 6);
                    return "GNFT";
                };
                const symbol = (formData.nftSymbol || "").trim() || deriveSymbol(nftName);
                constructorArgs = [
                    initialOwner,
                    nftName,
                    symbol,
                    maxSupply,
                    defaultRoyaltyBps,
                    royaltyReceiver,
                    paymentReceiver
                ];
            } else if (formData.projectERC === "1155") {
                // CollectionNFT(address initialOwner, string baseUri, uint256 _royaltyPercentage, address _royaltyReceiver, address _paymentReceiver)
                // Use minimal base URI - will set per-token URIs instead
                const baseURI = "ipfs://"; // Minimal - token URIs set individually
                constructorArgs = [initialOwner, baseURI, defaultRoyaltyBps, royaltyReceiver, paymentReceiver];
            } else {
                throw new Error("Invalid project ERC type for constructor arguments.");
            }

            const contractFactory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, signer);

            console.log("📝 Constructor args:", constructorArgs);
            console.log("🚀 Deploying contract...");

            // Let the node estimate gas; rely on MetaMask "Market" unless the RPC fails
            const deployedContract = await contractFactory.deploy(...constructorArgs);

            console.log("⏳ Waiting for deployment...");
            await deployedContract.waitForDeployment();
            const contractAddress = await deployedContract.getAddress();
            console.log("✅ Contract deployed at:", contractAddress);

            // Verify deployment was successful
            if (!contractAddress || contractAddress === "0x0000000000000000000000000000000000000000") {
                throw new Error("Contract deployment failed - invalid address returned");
            }

            // For ERC-1155: Set tokenMaxSupply for all token IDs
            if (formData.projectERC === "1155" && erc1155Assets.length > 0) {
                console.log("📝 Setting token max supplies for ERC-1155...");

                // Get a typed contract instance to call setTokenMaxSupply
                const erc1155Contract = new ethers.Contract(contractAddress, artifact.abi, signer) as any;

                const supplies = erc1155Assets.map((asset) => asset.supply);
                console.log("Supplies array:", supplies);
                let batchGasLimit;
                try {
                    const est = await erc1155Contract.estimateGas.setBatchTokenMaxSupply(supplies);
                    batchGasLimit = Math.floor(Number(est) * 1.2); // +20% buffer as number
                    console.log("Estimated gas for batch set:", est.toString(), "using", batchGasLimit);
                } catch (estimateErr) {
                    console.warn("Gas estimation failed for batch set, falling back to 800k", estimateErr);
                    batchGasLimit = 800000;
                }

                const setBatchTx = await erc1155Contract.setBatchTokenMaxSupply(supplies, {
                    gasLimit: batchGasLimit
                });
                console.log("⏳ Waiting for setBatchTokenMaxSupply tx...");
                await setBatchTx.wait();
                console.log("✅ All token max supplies set");
            }

            // 2. Upload Thumbnail to Pinata AFTER successful deployment
            let finalThumbnailUrl = formData.thumbnail;
            if (finalThumbnailUrl && finalThumbnailUrl.startsWith("data:image")) {
                console.log("📤 Uploading thumbnail to Pinata...");
                const timestamp = Date.now();
                const randomId = Math.random().toString(36).substring(2, 8);
                const uploadRes = await fetch("/api/pinata-upload-base64", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        base64Image: finalThumbnailUrl,
                        fileName: `${formData._id}-thumbnail-${timestamp}-${randomId}`,
                        projectFolder: formData._id
                    })
                });
                const uploadData = await uploadRes.json();
                if (!uploadRes.ok) {
                    console.warn("⚠️ Thumbnail upload failed, using base64:", uploadData);
                    // Don't fail the whole launch if thumbnail upload fails
                } else {
                    finalThumbnailUrl = uploadData.url;
                    console.log("✅ Thumbnail uploaded to Pinata:", finalThumbnailUrl);
                }
            }

            // 3. Update Project in MongoDB
            const updateProjectRes = await fetch(`/api/projects/${projectId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    launched: true,
                    contractAddress: contractAddress,
                    thumbnail: finalThumbnailUrl
                    // Potentially update baseTokenURI or other launch-related fields
                })
            });

            if (!updateProjectRes.ok) {
                const updateResult = await updateProjectRes.json();
                throw new Error(updateResult.message || "Failed to update project status after launch.");
            }

            alert(`Project launched successfully!\nContract: ${contractAddress}`);
            router.push("/dashboard"); // Redirect after successful launch
        } catch (err: any) {
            console.error("❌ Launch failed:", err);
            console.error("❌ Error details:", {
                message: err.message,
                code: err.code,
                reason: err.reason,
                data: err.data,
                transaction: err.transaction
            });

            // Try to decode revert reason from error data
            if (err.code === "CALL_EXCEPTION" && err.data) {
                try {
                    // Try to decode the error data as a revert reason
                    const decoder = new ethers.AbiCoder();
                    // Standard Error(string) signature
                    if (err.data.startsWith("0x08c379a0")) {
                        const decoded = decoder.decode(["string"], "0x" + err.data.slice(10));
                        console.error("❌ Contract revert reason:", decoded[0]);
                    }
                } catch (decodeErr) {
                    console.error("Could not decode revert reason");
                }
            }

            // Provide more helpful error messages
            let errorMessage = err.message || err.reason || "Unknown error occurred";

            if (err.code === "ACTION_REJECTED" || err.code === 4001) {
                errorMessage = "Transaction rejected by user";
            } else if (err.code === "INSUFFICIENT_FUNDS") {
                errorMessage = "Insufficient funds for gas fees";
            } else if (err.code === "CALL_EXCEPTION") {
                errorMessage =
                    "Contract deployment failed - execution reverted. Check constructor parameters and contract code.";
            } else if (err.code === "NETWORK_ERROR" || err.code === -32603) {
                errorMessage =
                    "Network error. Please check your connection and try again. Make sure you're on Polygon Amoy Testnet.";
            } else if (err.reason) {
                errorMessage = `Contract error: ${err.reason}`;
            } else if (err.data?.message) {
                errorMessage = `Transaction failed: ${err.data.message}`;
            } else if (err.message?.includes("gas")) {
                errorMessage = "Gas estimation failed. Try increasing gas limit or check network status.";
            }

            setError(errorMessage);
            alert(`Launch failed: ${errorMessage}`);
        } finally {
            setIsLaunching(false);
        }
    };

    // --- ASSET HANDLERS ---
    const handleLayoutImageChange = (
        e: React.ChangeEvent<HTMLInputElement>,
        setter: React.Dispatch<React.SetStateAction<ImageFile[]>>
    ) => {
        const files = e.target.files;
        if (files) setter((prev) => [...prev, ...Array.from(files)]);
    };

    const handleRemoveLayoutImage = (index: number, setter: React.Dispatch<React.SetStateAction<ImageFile[]>>) => {
        setter((prev) => prev.filter((_, i) => i !== index));
    };

    const handle1155ImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files) {
            const newAssets: Erc1155Asset[] = Array.from(files).map((file) => ({ image: file, supply: 1 }));
            setErc1155Assets((prev) => [...prev, ...newAssets]);
        }
    };

    const handle1155SupplyChange = (index: number, newSupply: number) => {
        const updatedAssets = [...erc1155Assets];
        updatedAssets[index].supply = Math.max(1, newSupply);
        setErc1155Assets(updatedAssets);
    };

    const handleRemove1155Image = (index: number) => {
        setErc1155Assets((prev) => prev.filter((_, i) => i !== index));
    };

    // --- SUBMISSION LOGIC ---
    const convertImageToBase64 = (image: ImageFile): Promise<string> => {
        return new Promise((resolve, reject) => {
            if (typeof image === "string") {
                resolve(image); // Already a Base64 string
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                if (typeof reader.result === "string") {
                    resolve(reader.result);
                } else {
                    reject(new Error("Failed to convert file to Base64."));
                }
            };
            reader.onerror = reject;
            reader.readAsDataURL(image);
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!projectId) return;
        setIsSubmitting(true);
        setError(null);

        try {
            let thumbnailUrl = formData.thumbnail;
            if (thumbnailFile) thumbnailUrl = await convertImageToBase64(thumbnailFile);

            // Convert Thailand time back to UTC for storage
            const utcMintTime = formData.mintTime ? fromThailandTime(formData.mintTime) : undefined;

            const finalPayload: Partial<ProjectFormData> = {
                ...formData,
                thumbnail: thumbnailUrl,
                mintTime: utcMintTime
            };

            if (formData.projectERC === "721") {
                finalPayload.assets = {
                    top: await Promise.all(topLayoutImages.map(convertImageToBase64)),
                    mid: await Promise.all(midLayoutImages.map(convertImageToBase64)),
                    bottom: await Promise.all(bottomLayoutImages.map(convertImageToBase64))
                };
            } else {
                finalPayload.assets = {
                    items: await Promise.all(
                        erc1155Assets.map(async (asset) => ({
                            url: await convertImageToBase64(asset.image),
                            supply: asset.supply
                        }))
                    )
                };
            }

            const res = await fetch(`/api/projects/${projectId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(finalPayload)
            });

            if (!res.ok) throw new Error((await res.json()).message || "Failed to update project.");

            alert("Project updated successfully!");
            router.push("/dashboard");
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    // --- RENDER METHODS ---
    const renderErc721Uploader = () => (
        <>
            {renderImageLayout("Top", topLayoutImages, setTopLayoutImages)}
            {renderImageLayout("Mid", midLayoutImages, setMidLayoutImages)}
            {renderImageLayout("Bottom", bottomLayoutImages, setBottomLayoutImages)}
        </>
    );

    const renderImageLayout = (
        label: string,
        images: ImageFile[],
        setter: React.Dispatch<React.SetStateAction<ImageFile[]>>
    ) => (
        <div className="bg-white border-mainGreen border-2 mt-4 rounded-lg p-3">
            <span className="pl-2 text-mainGreen w-full">
                {label} Layout [{images.length}/{maxImages}]
            </span>
            <label
                htmlFor={`file-upload-${label.toLowerCase()}`}
                className="flex flex-col justify-center items-center bg-[#CDCDCD] w-full h-[100px] rounded-lg my-2 cursor-pointer"
            >
                {images.length < maxImages ? (
                    <span className="text-white text-center text-[20px]">+ Select Image</span>
                ) : (
                    <span className="text-center text-red-500">Max images</span>
                )}
            </label>
            <input
                id={`file-upload-${label.toLowerCase()}`}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleLayoutImageChange(e, setter)}
                disabled={images.length >= maxImages}
            />
            <div className="flex flex-wrap justify-center">
                {images.map((image, index) => (
                    <div key={index} className="relative m-2">
                        <Image
                            width={100}
                            height={100}
                            src={typeof image === "string" ? image : URL.createObjectURL(image)}
                            alt={`Selected ${index + 1}`}
                            className="w-24 h-24 object-cover rounded-md"
                        />
                        <button
                            type="button"
                            onClick={() => handleRemoveLayoutImage(index, setter)}
                            className="absolute top-0 right-0 text-white bg-red-500 rounded-full w-6 h-6"
                        >
                            x
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );

    const renderErc1155Uploader = () => (
        <div className="bg-white border-mainGreen border-2 mt-4 rounded-lg p-3">
            <span className="pl-2 text-mainGreen w-full">
                Collection Assets [{erc1155Assets.length}/{maxImages}]
            </span>
            <label
                htmlFor="file-upload-1155"
                className="flex flex-col justify-center items-center bg-[#CDCDCD] w-full h-[100px] rounded-lg my-2 cursor-pointer"
            >
                {erc1155Assets.length < maxImages ? (
                    <span className="text-white text-center text-[20px]">+ Select Images</span>
                ) : (
                    <span className="text-center text-red-500">Max images</span>
                )}
            </label>
            <input
                id="file-upload-1155"
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handle1155ImageChange}
                disabled={erc1155Assets.length >= maxImages}
            />
            <div className="flex flex-wrap justify-center">
                {erc1155Assets.map((asset, index) => (
                    <div key={index} className="relative m-2 p-2 border rounded-md flex flex-col items-center">
                        <Image
                            width={100}
                            height={100}
                            src={typeof asset.image === "string" ? asset.image : URL.createObjectURL(asset.image)}
                            alt={`Asset ${index + 1}`}
                            className="w-24 h-24 object-cover rounded-md mb-2"
                        />
                        <button
                            type="button"
                            onClick={() => handleRemove1155Image(index)}
                            className="absolute top-1 right-1 text-white bg-red-500 rounded-full w-5 h-5 text-xs"
                        >
                            x
                        </button>
                        <label className="text-sm">Supply:</label>
                        <input
                            type="number"
                            value={asset.supply}
                            onChange={(e) => handle1155SupplyChange(index, parseInt(e.target.value, 10))}
                            className="w-20 text-center border rounded-md"
                            min="1"
                        />
                    </div>
                ))}
            </div>
        </div>
    );

    if (isLoading) return <p className="text-center mt-10">Loading...</p>;
    if (error && !formData.projectName) return <p className="text-center mt-10 text-red-500">Error: {error}</p>;

    const isProjectLaunched = formData.launched;
    const disableForm = isProjectLaunched || isLaunching;

    return (
        <div>
            <Header headerName="Edit Project" />
            <ConfirmationModal
                isOpen={isErcModalOpen}
                onCancel={() => setIsErcModalOpen(false)}
                onConfirm={confirmErcChange}
                title="Change Token Standard?"
            >
                <p>Are you sure you want to switch the token standard?</p>
                <p className="font-semibold text-red-600 mt-2">
                    All existing assets for the current standard will be cleared.
                </p>
            </ConfirmationModal>

            <ConfirmationModal
                isOpen={isDeleteModalOpen}
                onCancel={() => setIsDeleteModalOpen(false)}
                onConfirm={confirmDeleteProject}
                title="Delete Project?"
            >
                <p>Are you sure you want to delete this project?</p>
                <p className="font-semibold text-red-600 mt-2">This action cannot be undone.</p>
            </ConfirmationModal>

            <ConfirmationModal
                isOpen={isLaunchModalOpen}
                onCancel={() => setIsLaunchModalOpen(false)}
                onConfirm={confirmLaunchProject}
                title="Launch Project?"
            >
                <p>Are you sure you want to launch this project?</p>
                <p className="font-semibold text-red-600 mt-2">
                    Launching will deploy a smart contract and make the project immutable.
                </p>
                {isLaunching && <p className="text-blue-500 mt-2">Deploying contract, please wait...</p>}
            </ConfirmationModal>

            <form onSubmit={handleSubmit} className="p-3 grid gap-8 max-w-7xl m-auto md:grid-cols-2">
                {/* Left Column */}
                <div className="space-y-4">
                    <h2 className="text-xl font-semibold">Project Information</h2>
                    <div>
                        <label className="block text-sm font-medium">Token Standard</label>
                        <div className="flex rounded-md border border-gray-300 p-1 mt-1 bg-gray-200 w-fit shadow-sm">
                            <button
                                type="button"
                                onClick={() => handleErcTypeChange("721")}
                                className={`px-4 py-1 rounded-md text-sm ${
                                    formData.projectERC === "721" ? "bg-mainGreen text-white shadow" : "text-gray-600"
                                }`}
                                disabled={disableForm}
                            >
                                ERC-721
                            </button>
                            <button
                                type="button"
                                onClick={() => handleErcTypeChange("1155")}
                                className={`px-4 py-1 rounded-md text-sm ${
                                    formData.projectERC === "1155" ? "bg-mainGreen text-white shadow" : "text-gray-600"
                                }`}
                                disabled={disableForm}
                            >
                                ERC-1155
                            </button>
                        </div>
                    </div>
                    <div>
                        <label htmlFor="projectName" className="block text-sm font-medium">
                            Project Name
                        </label>
                        <input
                            id="projectName"
                            name="projectName"
                            value={formData.projectName || ""}
                            onChange={handleInputChange}
                            className="input-style"
                            required
                            disabled={disableForm}
                        />
                    </div>
                    {formData.projectERC === "721" && (
                        <>
                            <div>
                                <label htmlFor="nftName" className="block text-sm font-medium">
                                    NFT Name
                                </label>
                                <input
                                    id="nftName"
                                    name="nftName"
                                    value={formData.nftName || ""}
                                    onChange={handleInputChange}
                                    className="input-style"
                                    disabled={disableForm}
                                />
                            </div>
                            <div>
                                <label htmlFor="nftSymbol" className="block text-sm font-medium">
                                    NFT Symbol
                                </label>
                                <input
                                    id="nftSymbol"
                                    name="nftSymbol"
                                    value={formData.nftSymbol || ""}
                                    onChange={handleInputChange}
                                    className="input-style"
                                    disabled={disableForm}
                                />
                            </div>
                        </>
                    )}
                    <div>
                        <label htmlFor="description" className="block text-sm font-medium">
                            Description
                        </label>
                        <textarea
                            id="description"
                            name="description"
                            value={formData.description || ""}
                            onChange={handleInputChange}
                            className="input-style resize-none"
                            rows={4}
                            disabled={disableForm}
                        />
                    </div>
                    <div>
                        <label htmlFor="projectSupply" className="block text-sm font-medium">
                            Total Supply
                        </label>
                        <input
                            id="projectSupply"
                            name="projectSupply"
                            type="number"
                            value={formData.projectSupply || 0}
                            onChange={handleInputChange}
                            className="input-style"
                            required
                            disabled={disableForm || formData.projectERC === "1155"}
                        />
                        {formData.projectERC === "721" && (
                            <p className="text-xs text-gray-500 mt-1">
                                Max possible supply based on your assets: {maxSupply721}
                            </p>
                        )}
                    </div>
                    <div>
                        <label htmlFor="price" className="block text-sm font-medium">
                            Price per NFT (MATIC)
                        </label>
                        <input
                            id="price"
                            name="price"
                            type="number"
                            step="0.01"
                            min="0"
                            value={formData.price || 0}
                            onChange={handleInputChange}
                            className="input-style"
                            disabled={disableForm}
                        />
                    </div>
                    <div>
                        <label htmlFor="paymentReceiver" className="block text-sm font-medium">
                            Payment Receiver Wallet
                        </label>
                        <input
                            id="paymentReceiver"
                            name="paymentReceiver"
                            value={formData.paymentReceiver || ""}
                            onChange={handleInputChange}
                            className="input-style"
                            placeholder="0x..."
                            disabled={disableForm}
                        />
                    </div>
                    <div>
                        <label htmlFor="twitter" className="block text-sm font-medium">
                            Twitter
                        </label>
                        <input
                            id="twitter"
                            name="twitter"
                            value={formData.twitter || ""}
                            onChange={handleInputChange}
                            className="input-style"
                            disabled={disableForm}
                        />
                    </div>
                    <div>
                        <label htmlFor="discord" className="block text-sm font-medium">
                            Discord
                        </label>
                        <input
                            id="discord"
                            name="discord"
                            value={formData.discord || ""}
                            onChange={handleInputChange}
                            className="input-style"
                            disabled={disableForm}
                        />
                    </div>
                    <div>
                        <label htmlFor="telegram" className="block text-sm font-medium">
                            Telegram
                        </label>
                        <input
                            id="telegram"
                            name="telegram"
                            value={formData.telegram || ""}
                            onChange={handleInputChange}
                            className="input-style"
                            disabled={disableForm}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium">Project Thumbnail</label>
                        <div className="mt-1 flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-md">
                            <div className="w-48 h-48 mb-4 flex items-center justify-center bg-gray-100 rounded-md overflow-hidden">
                                {thumbnailPreview ? (
                                    <Image
                                        src={thumbnailPreview}
                                        alt="Thumbnail Preview"
                                        width={192}
                                        height={192}
                                        className="object-cover"
                                    />
                                ) : (
                                    <span className="text-sm text-gray-500">Image Preview</span>
                                )}
                            </div>
                            <input
                                id="thumbnail"
                                name="thumbnail"
                                type="file"
                                accept="image/*"
                                onChange={handleThumbnailChange}
                                className="hidden"
                                disabled={disableForm}
                            />
                            <label
                                htmlFor="thumbnail"
                                className="cursor-pointer bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50"
                                style={{ pointerEvents: disableForm ? "none" : "auto", opacity: disableForm ? 0.6 : 1 }}
                            >
                                Change Image
                            </label>
                        </div>
                    </div>
                    <div>
                        <label htmlFor="mintTime" className="block text-sm font-medium">
                            Mint Date and Time
                        </label>
                        <input
                            id="mintTime"
                            name="mintTime"
                            type="datetime-local"
                            value={formData.mintTime || ""}
                            onChange={handleInputChange}
                            className="input-style"
                            disabled={disableForm}
                        />
                    </div>
                </div>

                {/* Right Column */}
                <div className="space-y-4">
                    <h2 className="text-xl font-semibold">Assets</h2>
                    {formData.projectERC === "721" ? renderErc721Uploader() : renderErc1155Uploader()}
                </div>

                {/* Bottom Section */}
                <div className="md:col-span-2">
                    {error && <p className="text-red-500 text-center py-4">{error}</p>}
                    {isProjectLaunched && formData.contractAddress && (
                        <div className="text-center py-4">
                            <p className="text-lg font-semibold">Project Launched!</p>
                            <p>
                                Contract Address:{" "}
                                <a
                                    href={`https://amoy.polygonscan.com/address/${formData.contractAddress}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:underline"
                                >
                                    {formData.contractAddress}
                                </a>
                            </p>
                        </div>
                    )}
                    <div className="flex justify-center gap-4 pt-4 border-t">
                        <button
                            type="button"
                            onClick={() => router.push("/dashboard")}
                            className="cursor-pointer w-48 bg-black border-2 border-mainGreen text-mainGreen py-2 px-4 rounded-md text-center"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={disableForm}
                            className="cursor-pointer w-48 bg-mainGreen text-black py-2 px-4 rounded-md text-center disabled:bg-gray-400"
                        >
                            {isSubmitting ? "Saving..." : "Save Changes"}
                        </button>
                        {!isProjectLaunched && (
                            <button
                                type="button"
                                onClick={handleLaunchClick}
                                className="cursor-pointer w-48 bg-blue-500 text-white py-2 px-4 rounded-md text-center hover:bg-blue-600"
                                disabled={isLaunching}
                            >
                                {isLaunching ? "Launching..." : "Launch Project"}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleDeleteClick}
                            className="cursor-pointer w-48 bg-red-500 text-white py-2 px-4 rounded-md text-center hover:bg-red-600"
                            disabled={disableForm}
                        >
                            Delete Project
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
};

const EditProjectPage = () => (
    <Suspense fallback={<p className="text-center mt-10">Loading...</p>}>
        <EditProjectForm />
    </Suspense>
);

export default EditProjectPage;
