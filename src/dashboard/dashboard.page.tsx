"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Header from "../components/header.component";
import DashboardItemsPage from "./dashboard.items.page";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// SVGs for the empty state
import Warning from "../../public/Warning.svg";
import ImportIMG from "../../public/import.svg";

// Moved outside the main component
const LoadingSpinner = () => (
    <div className="flex justify-center items-center h-full">
        <span className="loading loading-spinner loading-lg"></span>
    </div>
);

// Moved outside the main component
const EmptyState = () => (
    <div className="flex flex-col items-center justify-center gap-6 rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm">
        <div className="flex items-center gap-4">
            <Image src={Warning} alt="Warning" className="w-10" />
            <p className="text-xl font-semibold">No projects yet. Please create one.</p>
        </div>
        <Link
            className="flex items-center gap-2 rounded-xl bg-lime-300 px-6 py-3 text-sm font-bold text-gray-900 shadow-lg shadow-lime-300/20 transition-transform hover:scale-105"
            href={"/projects/create"}
        >
            <Image src={ImportIMG} alt="ImportIMG" className="h-5 w-5" />
            Add New Project
        </Link>
    </div>
);

interface SummaryData {
    totalProjects: number;
    totalMinted: number;
    soldOutProjects: number;
}

interface SalesData {
    date: string;
    totalSales: number;
}

interface Analytics {
    totalTransactions: number;
    totalMinted: number;
    recentTransactions: any[];
    mintsByProject: { projectName: string; count: number }[];
    averagePrice: number;
    averageMintsPerDay: number;
}

export default function DashboardPage() {
    const [projects, setProjects] = useState<any[]>([]);
    const [summary, setSummary] = useState<SummaryData | null>(null);
    const [sales, setSales] = useState<SalesData[]>([]);
    const [analytics, setAnalytics] = useState<Analytics | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const accounts = await window.ethereum.request({ method: "eth_accounts" });
                if (accounts.length === 0) {
                    setError("Please connect your wallet.");
                    setIsLoading(false);
                    return;
                }
                const walletAddress = accounts[0];

                // Fetch projects
                const projectsResponse = await fetch(`/api/projects?walletAddress=${walletAddress}`);
                if (!projectsResponse.ok) throw new Error("Failed to fetch projects.");
                const projectsData = await projectsResponse.json();
                setProjects(projectsData);

                // Fetch summary data
                const summaryResponse = await fetch(`/api/dashboard/summary?walletAddress=${walletAddress}`);
                if (!summaryResponse.ok) throw new Error("Failed to fetch summary.");
                const summaryData = await summaryResponse.json();
                setSummary(summaryData);

                // Fetch sales data
                const salesResponse = await fetch(`/api/dashboard/sales-data`);
                if (!salesResponse.ok) throw new Error("Failed to fetch sales data.");
                const salesData = await salesResponse.json();
                setSales(salesData);

                // Fetch analytics data
                const analyticsResponse = await fetch(`/api/dashboard/analytics?walletAddress=${walletAddress}`);
                if (!analyticsResponse.ok) throw new Error("Failed to fetch analytics.");
                const analyticsData = await analyticsResponse.json();
                setAnalytics(analyticsData);
            } catch (err: any) {
                setError(err.message);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, []);

    const renderContent = () => {
        if (isLoading) {
            return <LoadingSpinner />;
        }
        if (error) {
            return <div className="text-center text-red-500">Error: {error}</div>;
        }

        const chartData = sales.map((item) => ({
            date: new Date(item.date).toLocaleDateString("th-TH", {
                timeZone: "Asia/Bangkok",
                month: "short",
                day: "numeric"
            }),
            totalSales: item.totalSales
        }));

        const runningProjects = summary ? summary.totalProjects - summary.soldOutProjects : 0;
        const totalProjects = summary ? summary.totalProjects : 0;
        const maxMintCount = analytics?.mintsByProject?.[0]?.count || 1;

        return (
            <div className="space-y-10">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap gap-3">
                        <div className="rounded-xl border border-gray-200 bg-white px-4 py-2 shadow-sm">
                            <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Running Projects
                            </p>
                            <p className="text-lg font-bold">{runningProjects}</p>
                        </div>
                        <div className="rounded-xl border border-gray-200 bg-white px-4 py-2 shadow-sm">
                            <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Total Minted
                            </p>
                            <p className="text-lg font-bold">{summary?.totalMinted ?? 0}</p>
                        </div>
                        <div className="rounded-xl border border-gray-200 bg-white px-4 py-2 shadow-sm">
                            <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Sold Out
                            </p>
                            <p className="text-lg font-bold text-lime-300">{summary?.soldOutProjects ?? 0}</p>
                        </div>
                        <div className="rounded-xl border border-gray-200 bg-white px-4 py-2 shadow-sm">
                            <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Avg Price (7d)
                            </p>
                            <p className="text-lg font-bold">
                                {analytics ? analytics.averagePrice.toFixed(4) : "0.0000"} POL
                            </p>
                        </div>
                        <div className="rounded-xl border border-l-4 border-lime-300 border-gray-200 bg-white px-4 py-2 shadow-sm">
                            <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Total Projects
                            </p>
                            <p className="text-lg font-bold">{totalProjects}</p>
                        </div>
                    </div>
                    <Link
                        className="flex items-center gap-2 rounded-xl bg-lime-300 px-6 py-3 text-sm font-bold text-gray-900 shadow-lg shadow-lime-300/20 transition-all hover:scale-105 active:scale-95"
                        href={"/projects/create"}
                    >
                        <Image src={ImportIMG} alt="ImportIMG" className="h-5 w-5" />
                        Create Project
                    </Link>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="lg:col-span-2 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                        <div className="mb-6 flex items-center justify-between">
                            <h3 className="text-lg font-bold">Total Mint (Last 7 Days)</h3>
                            <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-400">
                                <span className="h-3 w-3 rounded-full bg-lime-300"></span>
                                Mint Activity
                            </div>
                        </div>
                        <div className="relative h-64 w-full rounded-xl border border-slate-200 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] bg-[size:24px_24px]">
                            <div className="h-full w-full p-4">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={chartData} margin={{ top: 12, right: 16, left: -10, bottom: 8 }}>
                                        <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200" />
                                        <XAxis
                                            dataKey="date"
                                            tick={{ fontSize: 10 }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            tick={{ fontSize: 10 }}
                                            axisLine={false}
                                            tickLine={false}
                                            allowDecimals={false}
                                        />
                                        <Tooltip
                                            contentStyle={{ borderRadius: 12, borderColor: "#e5e7eb" }}
                                            formatter={(value) => [value as number, "Total"]}
                                            labelFormatter={(label) => `Date: ${label}`}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="totalSales"
                                            stroke="#bef264"
                                            strokeWidth={3}
                                            dot={{ r: 3, fill: "#bef264" }}
                                            activeDot={{ r: 5 }}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                        <h3 className="mb-6 text-lg font-bold text-center lg:text-left">Top 5 Projects by Mints</h3>
                        <div className="space-y-6">
                            {analytics && analytics.mintsByProject.length > 0 ? (
                                analytics.mintsByProject.map((item, index) => (
                                    <div key={index} className="space-y-2">
                                        <div className="flex justify-between text-sm">
                                            <span className="font-medium truncate pr-2">{item.projectName}</span>
                                            <span className="font-bold">{item.count}</span>
                                        </div>
                                        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                                            <div
                                                className="h-full rounded-full bg-lime-300"
                                                style={{ width: `${Math.max((item.count / maxMintCount) * 100, 15)}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <p className="text-sm text-slate-400">No mint activity yet.</p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h2 className="text-2xl font-bold">Your Projects</h2>
                    <div className="flex items-center gap-2">
                        <span className="text-sm text-slate-500">Sort by:</span>
                        <select className="cursor-pointer bg-transparent text-sm font-semibold focus:outline-none">
                            <option>Recently Added</option>
                            <option>Highest Mint</option>
                            <option>Launch Date</option>
                        </select>
                    </div>
                </div>

                {projects.length === 0 ? <EmptyState /> : <DashboardItemsPage projects={projects} />}
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-white text-slate-900">
            <Header headerName="Dashboard" />
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{renderContent()}</main>
        </div>
    );
}
