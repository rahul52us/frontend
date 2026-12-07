'use client'
import React, { useEffect } from 'react'
import dynamic from 'next/dynamic';
import { observer } from 'mobx-react-lite'
import { useRouter } from 'next/navigation';
import stores from '../../store/stores';
import { getDashboardCapabilities } from '../../utils/dashboardRole';

const ShopPage = dynamic(() => import("./component/Form"), { ssr: false });

const Page = observer(() => {
    const router = useRouter();
    const { user } = stores.auth;
    const { isSuperAdmin, canUseSellerMode } = getDashboardCapabilities(user);
    const canAccessShopOnboarding = isSuperAdmin || canUseSellerMode;

    useEffect(() => {
        if (user && !canAccessShopOnboarding) {
            // Basic permission check: only sellers/admins allowed on shop dashboard
            router.push('/');
        }
    }, [user, canAccessShopOnboarding, router]);

    if (user && !canAccessShopOnboarding) {
        return null; // Avoid flashing content before redirect
    }

    return (
        <ShopPage />
    )
})

export default Page
