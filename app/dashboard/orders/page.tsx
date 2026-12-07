
"use client";
import React, { useEffect } from 'react';
import { useRouter } from "next/navigation";
import { observer } from "mobx-react-lite";
import OrdersTab from "../components/Dashboard/tabs/OrdersTab";
import stores from "../../store/stores";
import CompanyRequiredState from "../components/common/CompanyRequiredState";
import { getDashboardCapabilities } from "../../utils/dashboardRole";

const OrdersPage = observer(() => {
    const router = useRouter();
    const { user } = stores.auth;
    const { isSuperAdmin, hasCompany, isBuyerOnly } = getDashboardCapabilities(user);

    useEffect(() => {
        if (user && isBuyerOnly) {
            router.replace("/dashboard/my-orders");
        }
    }, [user, isBuyerOnly, router]);

    if (user && isBuyerOnly) {
        return null;
    }

    if (!isSuperAdmin && !hasCompany) {
        return <CompanyRequiredState />;
    }

    return (
        <>
            <OrdersTab />
        </>
    );
});

export default OrdersPage;
