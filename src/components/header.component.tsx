"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Image from "next/image";
import Hamburger from "../../public/hamburger.svg";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";

declare global {
    interface Window {
        ethereum: any;
    }
}

const Header = (props: any) => {
    const router = useRouter();
    const { headerName } = props;

    const main1 = "flex flex-row justify-between text-mainGreen px-3 bg-white pt-10 pb-[15px] z-[100] sticky top-0";

    const [menuHamburger, setMenuHamburger] = useState<boolean>(false);
    const [account, setAccount] = useState<string | null>(null);
    const [authChecked, setAuthChecked] = useState<boolean>(false);
    const skipKey = "walletSkipReconnect";
    const pathname = usePathname();
    const menuRef = useRef<HTMLDivElement>(null);

    const handleUserLogin = useCallback(async (walletAddress: string) => {
        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ walletAddress })
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || "Something went wrong");
            }
            console.log("Login/Register successful:", data.user);
            return data.user;
        } catch (error) {
            console.error("Failed to login:", error);
        }
    }, []);

    const checkIfWalletIsConnected = useCallback(async () => {
        if (window.ethereum) {
            // Respect user logout choice and skip auto-reconnect until they explicitly connect again
            if (typeof window !== "undefined" && localStorage.getItem(skipKey) === "true") {
                setAuthChecked(true);
                return;
            }
            try {
                const accounts = await window.ethereum.request({ method: "eth_accounts" });
                if (accounts.length > 0) {
                    const userAccount = accounts[0];
                    setAccount(userAccount);
                    await handleUserLogin(userAccount);
                }
            } catch (error) {
                console.error("Error checking for connected wallet: ", error);
            } finally {
                setAuthChecked(true);
            }
        } else {
            setAuthChecked(true);
        }
    }, [handleUserLogin]);

    useEffect(() => {
        checkIfWalletIsConnected();

        if (window.ethereum) {
            const handleAccountsChanged = (accounts: string[]) => {
                if (accounts.length > 0) {
                    const userAccount = accounts[0];
                    setAccount(userAccount);
                    handleUserLogin(userAccount);
                } else {
                    setAccount(null);
                    localStorage.setItem(skipKey, "true");
                    router.push("/");
                }
            };
            window.ethereum.on("accountsChanged", handleAccountsChanged);

            return () => {
                if (window.ethereum.removeListener) {
                    window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
                }
            };
        }
    }, [checkIfWalletIsConnected, handleUserLogin, router]);

    // Route guard: allow unauthenticated only on home and market
    useEffect(() => {
        const publicPaths = ["/", "/market"];
        if (authChecked && !account && pathname && !publicPaths.includes(pathname)) {
            router.push("/");
        }
    }, [account, authChecked, pathname, router]);

    // Function to connect wallet on button click
    const connectWallet = async (): Promise<string | null> => {
        if (!window.ethereum) {
            alert("MetaMask is not installed. Please install it to continue.");
            return null;
        }
        try {
            // Force prompt every time
            await window.ethereum.request({
                method: "wallet_requestPermissions",
                params: [{ eth_accounts: {} }]
            });
            const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
            if (accounts.length > 0) {
                const userAccount = accounts[0];
                setAccount(userAccount);
                localStorage.removeItem(skipKey);
                await handleUserLogin(userAccount);
                return userAccount;
            }
        } catch (error) {
            console.log("Connection error: ", error);
        }
        return null;
    };

    const logout = () => {
        setAccount(null);
        setMenuHamburger(false);
        // prevent auto-reconnect after logout
        localStorage.setItem(skipKey, "true");
        router.push("/");
    };

    // Allow other components (e.g., Get Started button) to trigger connect & optional redirect
    useEffect(() => {
        const handler = async (event: Event) => {
            const detail = (event as CustomEvent<{ redirect?: string }>).detail;
            const addr = await connectWallet();
            if (addr && detail?.redirect) {
                router.push(detail.redirect);
            }
        };
        window.addEventListener("app-connect-wallet", handler as EventListener);
        return () => window.removeEventListener("app-connect-wallet", handler as EventListener);
    }, [connectWallet, router]);

    // Function to shorten wallet address for display
    const shortenAddress = (address: string) => {
        if (!address) return "";
        return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
    };

    const onSetMenuHamburger = () => {
        setMenuHamburger(!menuHamburger);
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setMenuHamburger(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [menuRef]);

    return (
        <div className={`${main1}`}>
            <Link href={"/"} className="flex text-[34px]">
                NFT
            </Link>
            <div className="absolute left-1/2 transform -translate-x-1/2 text-[18px]">{headerName}</div>
            {!account ? (
                <button
                    className="flex border-2 border-mainGreen px-[10px] py-[7px] text-[18px] rounded-xl items-center h-fit"
                    onClick={connectWallet}
                >
                    Connect
                </button>
            ) : (
                <div className="relative" ref={menuRef}>
                    <button
                        className="flex border-2 border-mainGreen px-[10px] py-[7px] text-[18px] rounded-md items-center hover:bg-lime-200/50"
                        onClick={onSetMenuHamburger}
                    >
                        <Image src={Hamburger} alt="Hamburger" />
                    </button>
                    {menuHamburger && (
                        <div className="w-[120px] h-fit absolute right-0 mt-1 border-2 border-mainGreen rounded-md p-3 bg-white shadow-md">
                            <Link
                                href={"/"}
                                onClick={() => setMenuHamburger(false)}
                                className="w-full flex text-center justify-center hover:bg-lime-200/50"
                            >
                                Home
                            </Link>

                            <hr className="my-2 border-mainGreen" />
                            <Link
                                href={"/dashboard"}
                                onClick={() => setMenuHamburger(false)}
                                className="w-full flex text-center justify-center hover:bg-lime-200/50"
                            >
                                Dashboard
                            </Link>
                            <hr className="my-2 border-mainGreen" />
                            <Link
                                href={"/market"}
                                onClick={() => setMenuHamburger(false)}
                                className="w-full flex text-center justify-center hover:bg-lime-200/50"
                            >
                                Market
                            </Link>

                            <hr className="my-2 border-mainGreen" />
                            <Link
                                href={"/collection"}
                                onClick={() => setMenuHamburger(false)}
                                className="w-full flex text-center justify-center hover:bg-lime-200/50"
                            >
                                My NFTs
                            </Link>

                            <hr className="my-2 border-mainGreen" />
                            <div className="w-full text-center truncate" title={account}>
                                {shortenAddress(account)}
                            </div>
                            <button className="w-full text-red-500 hover:bg-red-100/50 mt-2" onClick={logout}>
                                Logout
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default Header;
