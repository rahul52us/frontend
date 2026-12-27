import { useState, useCallback, useEffect, useRef } from "react";
import stores from "../../../../store/stores";

export const useShopList = () => {
    const { companyStore } = stores;
    const [shops, setShops] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalShops, setTotalShops] = useState(0);
    const [reviewStatus, setReviewStatus] = useState("pending");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchQuery.trim());
        }, 350);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    const fetchShops = useCallback(
        (
            page: number,
            nextReviewStatus: string = reviewStatus,
            overrideStart: string = startDate,
            overrideEnd: string = endDate,
            overrideSearch: string = debouncedSearch
        ) => {
            setLoading(true);
            const payload: any = {
                limit: 10,
                page: page,
                shopStatus: "all",
                reviewStatus: nextReviewStatus,
                includeInactive: true,
            };
            if (overrideStart) payload.startDate = overrideStart;
            if (overrideEnd) payload.endDate = overrideEnd;
            if (overrideSearch) payload.name = overrideSearch;

            companyStore
                .getAllShops(payload, true)
                .then((res: any) => {
                    if (res?.data?.data) {
                        setShops(res.data.data);
                        setTotalPages(res.data.totalPages || 1);
                        setTotalShops(res.data.total || 0);
                    }
                })
                .catch((err: any) => {
                    console.error("Failed to fetch shops:", err);
                })
                .finally(() => {
                    setLoading(false);
                });
        },
        [companyStore, reviewStatus, startDate, endDate, debouncedSearch]
    );

    const prevFilterKeyRef = useRef<string>("");

    useEffect(() => {
        const filterKey = `${reviewStatus}_${startDate}_${endDate}_${debouncedSearch}`;
        const filterChanged = prevFilterKeyRef.current !== "" && prevFilterKeyRef.current !== filterKey;
        prevFilterKeyRef.current = filterKey;

        if (filterChanged && currentPage !== 1) {
            setCurrentPage(1);
            return;
        }
        fetchShops(currentPage, reviewStatus, startDate, endDate, debouncedSearch);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentPage, reviewStatus, startDate, endDate, debouncedSearch]);

    return {
        shops,
        loading,
        currentPage,
        totalPages,
        totalShops,
        reviewStatus,
        startDate,
        endDate,
        searchQuery,
        setStartDate,
        setEndDate,
        setSearchQuery,
        setReviewStatus,
        setCurrentPage,
        fetchShops,
    };
};


