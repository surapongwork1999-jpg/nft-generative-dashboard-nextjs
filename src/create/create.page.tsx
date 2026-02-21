"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Header from "../components/header.component";
import Image from "next/image";

// A simple utility to format numbers to two digits (e.g., 7 -> "07")
const pad = (num: number) => num.toString().padStart(2, "0");

// --- TIMEZONE HELPER FUNCTION ---
// Convert datetime from Thailand timezone (GMT+7) to UTC for storage
// Input format: "YYYY-MM-DDTHH:mm:ss" (Thailand time)
// Output format: ISO string in UTC
const fromThailandTimeToUTC = (dateStr: string, timeStr: string): string => {
    if (!dateStr || !timeStr) return "";
    const localTimeString = `${dateStr}T${timeStr}:00`;
    const date = new Date(localTimeString);
    // Subtract 7 hours to convert from Thailand time to UTC
    const utcDate = new Date(date.getTime() - 7 * 60 * 60 * 1000);
    return utcDate.toISOString();
};

interface ProjectFormData {
    projectName: string;
    description: string;
    nftName: string;
    nftSymbol: string;
    projectERC: "721" | "1155";
    projectSupply: number;
    twitter: string;
    discord: string;
    telegram: string;
    mintDate: string; // For <input type="date">
    mintTime: string; // For <input type="time">
    price: number;
    paymentReceiver: string;
}

const Create = () => {
    const router = useRouter();
    const [walletAddress, setWalletAddress] = useState<string | null>(null);
    const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
    const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
    const [formData, setFormData] = useState<ProjectFormData>({
        projectName: "",
        description: "",
        nftName: "",
        nftSymbol: "",
        projectERC: "721",
        projectSupply: 1000,
        twitter: "",
        discord: "",
        telegram: "",
        mintDate: "",
        mintTime: "10:00",
        price: 0,
        paymentReceiver: ""
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const getWalletAddress = async () => {
            if (window.ethereum) {
                try {
                    const accounts = await window.ethereum.request({ method: "eth_accounts" });
                    if (accounts.length > 0) {
                        setWalletAddress(accounts[0]);
                    } else {
                        alert("Please connect your wallet first.");
                        router.push("/");
                    }
                } catch (err) {
                    console.error("Error fetching wallet address:", err);
                }
            }
        };
        getWalletAddress();
    }, [router]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const convertImageToBase64 = (image: File): Promise<string> => {
        return new Promise((resolve, reject) => {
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

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setThumbnailFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setThumbnailPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!walletAddress) {
            setError("Wallet is not connected.");
            return;
        }

        setIsSubmitting(true);
        setError(null);

        try {
            let thumbnailUrl = "";
            if (thumbnailFile) {
                thumbnailUrl = await convertImageToBase64(thumbnailFile);
            }

            // Convert Thailand time to UTC for storage
            const finalMintTime =
                formData.mintDate && formData.mintTime
                    ? fromThailandTimeToUTC(formData.mintDate, formData.mintTime)
                    : undefined;

            const payload = {
                ...formData,
                mintTime: finalMintTime,
                thumbnail: thumbnailUrl,
                creatorWalletAddress: walletAddress,
                paymentReceiver: formData.paymentReceiver || walletAddress
            };

            const response = await fetch("/api/projects", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            const result = await response.json();
            if (!response.ok) throw new Error(result.message || "Failed to create project.");

            alert("Project created successfully!");
            router.push("/dashboard");
        } catch (err: any) {
            setError(err.message);
            console.error(err);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div>
            <Header headerName="Create New Project" />
            <div className="p-3 grid gap-y-4 max-w-4xl m-auto">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="flex flex-col md:flex-row gap-8">
                        {/* Left Column */}
                        <div className="md:w-1/2 space-y-4">
                            <h2 className="text-xl font-semibold">Project Information</h2>
                            <div>
                                <label htmlFor="projectName" className="block text-sm font-medium">
                                    Project Name
                                </label>
                                <input
                                    id="projectName"
                                    name="projectName"
                                    value={formData.projectName}
                                    onChange={handleInputChange}
                                    className="input-style"
                                    required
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
                                            value={formData.nftName}
                                            onChange={handleInputChange}
                                            className="input-style"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="nftSymbol" className="block text-sm font-medium">
                                            NFT Symbol
                                        </label>
                                        <input
                                            id="nftSymbol"
                                            name="nftSymbol"
                                            value={formData.nftSymbol}
                                            onChange={handleInputChange}
                                            className="input-style"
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
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    className="input-style resize-none"
                                    rows={4}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium">Token Standard</label>
                                <div className="flex rounded-md border border-gray-300 p-1 mt-1 bg-gray-200 w-fit shadow-sm">
                                    <button
                                        type="button"
                                        onClick={() => setFormData((prev) => ({ ...prev, projectERC: "721" }))}
                                        className={`px-4 py-1 rounded-md text-sm ${formData.projectERC === "721" ? "bg-mainGreen text-white shadow" : "text-gray-600"}`}
                                    >
                                        ERC-721
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setFormData((prev) => ({ ...prev, projectERC: "1155" }))}
                                        className={`px-4 py-1 rounded-md text-sm ${formData.projectERC === "1155" ? "bg-mainGreen text-white shadow" : "text-gray-600"}`}
                                    >
                                        ERC-1155
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label htmlFor="projectSupply" className="block text-sm font-medium">
                                    Total Supply
                                </label>
                                <input
                                    id="projectSupply"
                                    name="projectSupply"
                                    type="number"
                                    value={formData.projectSupply}
                                    onChange={handleInputChange}
                                    className="input-style"
                                    required
                                />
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
                                    value={formData.price}
                                    onChange={handleInputChange}
                                    className="input-style"
                                />
                            </div>
                            <div>
                                <label htmlFor="paymentReceiver" className="block text-sm font-medium">
                                    Payment Receiver Wallet
                                </label>
                                <input
                                    id="paymentReceiver"
                                    name="paymentReceiver"
                                    value={formData.paymentReceiver}
                                    onChange={handleInputChange}
                                    className="input-style"
                                    placeholder="0x..."
                                />
                            </div>
                            <div>
                                <label htmlFor="twitter" className="block text-sm font-medium">
                                    Twitter
                                </label>
                                <input
                                    id="twitter"
                                    name="twitter"
                                    value={formData.twitter}
                                    onChange={handleInputChange}
                                    className="input-style"
                                />
                            </div>
                            <div>
                                <label htmlFor="discord" className="block text-sm font-medium">
                                    Discord
                                </label>
                                <input
                                    id="discord"
                                    name="discord"
                                    value={formData.discord}
                                    onChange={handleInputChange}
                                    className="input-style"
                                />
                            </div>
                            <div>
                                <label htmlFor="telegram" className="block text-sm font-medium">
                                    Telegram
                                </label>
                                <input
                                    id="telegram"
                                    name="telegram"
                                    value={formData.telegram}
                                    onChange={handleInputChange}
                                    className="input-style"
                                />
                            </div>
                        </div>

                        {/* Right Column */}
                        <div className="md:w-1/2 space-y-4">
                            <h2 className="text-xl font-semibold">Launch Details</h2>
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
                                        onChange={handleFileChange}
                                        className="hidden"
                                    />
                                    <label
                                        htmlFor="thumbnail"
                                        className="cursor-pointer bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50"
                                    >
                                        Select Image
                                    </label>
                                </div>
                            </div>
                            <div>
                                <label htmlFor="mintDate" className="block text-sm font-medium">
                                    Mint Date
                                </label>
                                <input
                                    id="mintDate"
                                    name="mintDate"
                                    type="date"
                                    value={formData.mintDate}
                                    onChange={handleInputChange}
                                    className="input-style"
                                />
                            </div>
                            <div>
                                <label htmlFor="mintTime" className="block text-sm font-medium">
                                    Mint Time
                                </label>
                                <input
                                    id="mintTime"
                                    name="mintTime"
                                    type="time"
                                    value={formData.mintTime}
                                    onChange={handleInputChange}
                                    className="input-style"
                                />
                            </div>
                        </div>
                    </div>

                    {error && <p className="text-red-500 text-center py-4">{error}</p>}

                    {/* Bottom Buttons */}
                    <div className="flex justify-center gap-4 pt-4 border-t">
                        <button
                            type="button"
                            onClick={() => router.back()}
                            className="cursor-pointer w-48 bg-black border-2 border-mainGreen text-mainGreen py-2 px-4 rounded-md text-center"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="cursor-pointer w-48 bg-mainGreen text-black py-2 px-4 rounded-md text-center disabled:bg-gray-400"
                        >
                            {isSubmitting ? "Saving..." : "Submit"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default Create;
