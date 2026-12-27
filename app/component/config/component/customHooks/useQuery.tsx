"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function useQueryParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Function to get the query parameter
  const getQueryParam = (param: string, defaultValue: any = null) => {
    const value = searchParams?.get(param) ?? null;

    if (param === "page" || param === "limit") {
      const numericValue = Number(value);
      if (!value || isNaN(numericValue) || numericValue <= 0) {
        return param === "page" ? 1 : 10;
      }
      return numericValue;
    }

    return value || defaultValue;
  };

  // Function to set the query parameter
  const setQueryParam = (param: string, value: string) => {
    const params = new URLSearchParams(searchParams?.toString() || "");
    if (value) {
      params.set(param, value);
    } else {
      params.delete(param);
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname || "/");
  };

  return { getQueryParam, setQueryParam };
}

// If you need to directly use URLSearchParams, you can use this as a custom hook too:
const useQuery = () => {
  return new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
};

export default useQuery;
