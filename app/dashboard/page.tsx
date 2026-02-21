"use client";

import React, { use, useEffect, useState } from "react";
import DashboardPage from "@/src/dashboard/dashboard.page";

export default function Dashboard(params: { searchParams: Promise<Record<string, string>> }) {
    const searchParams = use(params.searchParams);
    const value = searchParams?.item;
    const [chkTypePage, setChkTypePage] = useState<boolean>(true);

    console.log("value", value);

    useEffect(() => {
        if (value) {
            setChkTypePage(false);
        }
    }, [value]);

    return (
        <div className="flex flex-row justify-center bg-white">
            <DashboardPage />
        </div>
    );
}
