"use client";
import { useEffect, useState } from "react";
import Header from "../components/header.component";
import Image from "next/image";
import Link from "next/link";

// Updated interface to include social links and supply info
interface LaunchedProject {
    _id: string;
    projectName: string;
    description: string;
    thumbnail: string;
    contractAddress: string;
    projectERC: "721" | "1155";
    twitter?: string;
    discord?: string;
    telegram?: string;
    mintedCount: number;
    projectSupply: number;
    mintTime?: string; // ISO string from database (UTC)
}

const ProjectCard = ({ project }: { project: LaunchedProject }) => {
    // Check if mint is open
    const now = new Date().getTime();
    const mintTime = project.mintTime ? new Date(project.mintTime).getTime() : 0;
    const isMintOpen = !project.mintTime || now >= mintTime;

    // Format mint time for display (Thailand timezone)
    const getMintTimeDisplay = () => {
        if (!project.mintTime) return null;

        const date = new Date(project.mintTime);
        // Add 7 hours to convert from UTC to Thailand timezone (GMT+7)
        const thailandTime = new Date(date.getTime() + 7 * 60 * 60 * 1000);

        return new Intl.DateTimeFormat("th-TH", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }).format(thailandTime);
    };

    return (
        <div className="border bg-white border-gray-200 rounded-lg overflow-hidden shadow-md transform transition-transform hover:scale-105 flex flex-col p-2">
            <div className="relative w-full h-56 rounded-xl">
                <Image
                    src={project.thumbnail || "/placeholder.png"}
                    alt={`${project.projectName} thumbnail`}
                    fill
                    style={{ objectFit: "contain" }} // Changed to 'contain' to show the full image
                    className="bg-gray-100"
                />
            </div>

            <div className="p-4 flex flex-col flex-grow ">
                <h3 className="text-xl font-bold text-mainGreen truncate">{project.projectName}</h3>
                <p className="text-gray-600 h-12 overflow-hidden text-ellipsis mt-1 flex-grow text-xs">
                    {project.description}
                </p>

                {/* Mint Progress */}
                <div className="mt-2">
                    <div className="flex justify-between text-xs text-gray-600 mb-1">
                        <span>Minted</span>
                        <span className="font-semibold">
                            {project.mintedCount} / {project.projectSupply}
                        </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                        <div
                            className="bg-mainGreen h-1.5 rounded-full transition-all"
                            style={{ width: `${Math.min((project.mintedCount / project.projectSupply) * 100, 100)}%` }}
                        ></div>
                    </div>
                </div>

                {/* Social Links */}
                <div className="flex items-center space-x-3 mt-3 justify-center">
                    {project.twitter && (
                        <a href={project.twitter} target="_blank" rel="noopener noreferrer">
                            <Image src="/X.svg" alt="Twitter" width={24} height={24} />
                        </a>
                    )}
                    {project.discord && (
                        <a href={project.discord} target="_blank" rel="noopener noreferrer">
                            <Image src="/Dis.svg" alt="Discord" width={24} height={24} />
                        </a>
                    )}
                    {project.telegram && (
                        <a href={project.telegram} target="_blank" rel="noopener noreferrer">
                            <Image src="/Tele.svg" alt="Telegram" width={24} height={24} />
                        </a>
                    )}
                </div>

                {/* Mint Status */}
                {!isMintOpen && project.mintTime && (
                    <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <p className="text-xs font-semibold text-yellow-800 text-center">🕒 Mint Opens On:</p>
                        <p className="text-sm font-bold text-yellow-900 text-center mt-1">{getMintTimeDisplay()}</p>
                    </div>
                )}

                {isMintOpen && project.mintTime && (
                    <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                        <p className="text-xs font-semibold text-green-800 text-center">✅ เปิด Mint ตั้งแต่:</p>
                        <p className="text-sm font-bold text-green-900 text-center mt-1">{getMintTimeDisplay()}</p>
                    </div>
                )}

                {isMintOpen ? (
                    <Link href={`/mint?contractAddress=${project.contractAddress}`} passHref>
                        <button className="mt-4 w-full bg-mainGreen text-black font-bold py-2 px-4 rounded-md hover:bg-green-400 transition-colors">
                            Go to Mint
                        </button>
                    </Link>
                ) : (
                    <button
                        disabled
                        className="mt-4 w-full bg-gray-300 text-gray-500 font-bold py-2 px-4 rounded-md cursor-not-allowed"
                    >
                        Mint Not Yet Open
                    </button>
                )}
            </div>
        </div>
    );
};

export default function MarketPage() {
    const [projects, setProjects] = useState<LaunchedProject[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        const fetchLaunchedProjects = async () => {
            try {
                const response = await fetch("/api/projects/launched");
                if (!response.ok) {
                    throw new Error("Failed to fetch projects.");
                }
                const data = await response.json();
                setProjects(data);
            } catch (err: any) {
                setError(err.message);
            } finally {
                setIsLoading(false);
            }
        };

        fetchLaunchedProjects();
    }, []);

    const filteredProjects = projects.filter((project) =>
        project.projectName.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const renderContent = () => {
        if (isLoading) {
            return <p className="text-center text-mainGreen mt-10">Loading projects...</p>;
        }
        if (error) {
            return <p className="text-center text-red-500 mt-10">Error: {error}</p>;
        }
        if (projects.length > 0 && filteredProjects.length === 0) {
            return <p className="text-center text-gray-500 mt-10">No projects match your search.</p>;
        }
        if (projects.length === 0) {
            return <p className="text-center text-gray-500 mt-10">No launched projects found.</p>;
        }
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {filteredProjects.map((project) => (
                    <ProjectCard key={project._id} project={project} />
                ))}
            </div>
        );
    };

    return (
        <div className="bg-white min-h-screen">
            <Header headerName="Marketplace" />
            <main className="p-5">
                {/* Top bar for search and count */}
                <div className="mb-6 p-4 bg-gray-50 border rounded-lg flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="text-lg text-gray-800">
                        <span className="font-bold text-mainGreen">{filteredProjects.length}</span> Projects Available
                    </div>
                    <div className="w-full md:w-1/3">
                        <input
                            type="text"
                            placeholder="Search by project name..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full px-4 py-2 rounded-md bg-white text-black border border-gray-300 focus:outline-none focus:ring-2 focus:ring-mainGreen"
                        />
                    </div>
                </div>

                {renderContent()}
            </main>
        </div>
    );
}
