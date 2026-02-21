"use client";

import { useRouter } from "next/navigation";
import Header from "../components/header.component";

const HomePage = () => {
    const router = useRouter();
    return (
        <div className="flex flex-col w-full h-screen relative ">
            <Header />

            <div className="flex flex-col w-full px-[28px] h-screen gap-10   pt-[28px] justify-center text-center ">
                <div className="text-[67px] bg-gradient-to-r from-mainGreen to-green-300 bg-clip-text text-transparent">
                    CREATE YOUR OWN NFT FROM OUR TOOLS
                </div>
                <div className="text-[26px] bg-gradient-to-r from-mainGreen to-green-300 bg-clip-text text-transparent">
                    สร้าง NFT ของคุณง่ายๆ ด้วยเครื่องมือของเรา ไม่กี่ขั้นตอน
                </div>
                <div>
                    <button
                        className="px-[10px] py-[7px] text-[18px] w-fit  border-2 border-mainGreen bg-mainGreen text-white rounded-xl border-opacity-50"
                        onClick={async () => {
                            if (typeof window !== "undefined" && window.ethereum) {
                                try {
                                    const accounts = await window.ethereum.request({ method: "eth_accounts" });
                                    if (Array.isArray(accounts) && accounts.length > 0) {
                                        router.push("/dashboard");
                                        return;
                                    }
                                } catch (err) {
                                    console.warn("Check accounts failed", err);
                                }
                            }
                            const evt = new CustomEvent("app-connect-wallet", { detail: { redirect: "/dashboard" } });
                            window.dispatchEvent(evt);
                        }}
                    >
                        Get Started
                    </button>
                </div>
            </div>
        </div>
    );
};

export default HomePage;
