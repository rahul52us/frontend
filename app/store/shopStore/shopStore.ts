import axios from "axios";
import { makeAutoObservable } from "mobx";
class ShopStore {
  shop: any = {
    loading: true,
    data: [],
    totalPages: 1
  }
  followedShopIds: string[] = [];
  followedShopsLoading: boolean = false;
  productsCache: any = null;
  lastProductsPayload: string | null = null;
  shopsCache: any = null;
  lastShopsPayload: string | null = null;
  private allShopProductsCache: any = null;
  private productsCacheMap = new Map<string, any>();
  private shopsCacheMap = new Map<string, any>();
  private inFlightProductsMap = new Map<string, Promise<any>>();
  private inFlightShopsMap = new Map<string, Promise<any>>();
  private inFlightAllShopProductsPromise: Promise<any> | null = null;
  private inFlightProductByIdMap = new Map<string, Promise<any>>();
  private productByIdCacheMap = new Map<string, { data: any; expiresAt: number }>();

  constructor() {
    makeAutoObservable(this);
  }

  private allShopProductsQueryCacheMap = new Map<string, { data: any; expiresAt: number }>();
  private inFlightAllShopProductsMap = new Map<string, Promise<any>>();
  private filterFacetsCacheMap = new Map<string, { data: any; expiresAt: number }>();
  private filterFacetsInFlightMap = new Map<string, Promise<any>>();
  private recommendedCacheMap = new Map<string, { data: any[]; expiresAt: number }>();
  private followedDealsCacheMap = new Map<string, { data: any[]; expiresAt: number }>();
  private followedDealsInFlightMap = new Map<string, Promise<any[]>>();
  private followVersion = 0;

  private clearProductCaches() {
    this.productsCache = null;
    this.lastProductsPayload = null;
    this.productsCacheMap.clear();
    this.allShopProductsCache = null;
    this.allShopProductsQueryCacheMap.clear();
    this.filterFacetsCacheMap.clear();
    this.recommendedCacheMap.clear();
    this.followedDealsCacheMap.clear();
    this.productByIdCacheMap.clear();
  }

  getAllShops = async (sendData: any, forceRefresh: boolean = false) => {
    const { page = 1 } = sendData;
    const currentPayload = JSON.stringify(sendData);

    const cachedResponse = !forceRefresh ? this.shopsCacheMap.get(currentPayload) : undefined;
    if (cachedResponse) {
      const cachedShops = Array.isArray(cachedResponse?.data?.data?.data) ? cachedResponse.data.data.data : [];
      this.shop.data = cachedShops;
      this.shop.totalPages = cachedResponse?.data?.data?.totalPages || 1;
      this.shop.totalCount = cachedResponse?.data?.data?.total || 0;
      this.shop.currentPage = page;
      this.shop.loading = false;
      return cachedResponse;
    }

    if (!forceRefresh) {
      const pending = this.inFlightShopsMap.get(currentPayload);
      if (pending) return pending;
    }

    this.shop.loading = true;

    const requestPromise = (async () => {
      try {
        const response = await axios.post(`/company`, sendData);
        const newShops = response.data?.data?.data || [];

        if (page === 1) {
          this.shop.data = newShops;
          if (this.shopsCacheMap.size >= 15) {
            const oldestKey = this.shopsCacheMap.keys().next().value;
            if (oldestKey !== undefined) this.shopsCacheMap.delete(oldestKey);
          }
          this.shopsCacheMap.set(currentPayload, response);
        } else {
          this.shop.data = [...(this.shop.data || []), ...newShops];
        }

        this.shop.totalPages = response?.data?.data?.totalPages || 1;
        this.shop.totalCount = response?.data?.data?.total || 0;
        this.shop.currentPage = page;

        // Update legacy last cache fields as well
        this.shopsCache = response;
        this.lastShopsPayload = currentPayload;

        return response;
      } catch (err: any) {
        return Promise.reject(err?.response?.data || err.message);
      } finally {
        this.inFlightShopsMap.delete(currentPayload);
        this.shop.loading = false;
      }
    })();

    this.inFlightShopsMap.set(currentPayload, requestPromise);
    return requestPromise;
  };


  getSingleShop = async (sendData: any) => {
    try {
      const response = await axios.get(`/company/${sendData.title}`);
      return response.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    } finally {
    }
  };

  getSingleShopById = async (id: string) => {
    try {
      const response = await axios.get(`/company/id/${id}`);
      return response.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    } finally {
    }
  };

  getAllShopProducts = async (
    forceRefresh: boolean = false,
    queryParams?: Record<string, string | number | boolean | undefined>
  ) => {
    const hasQueryParams = Boolean(
      queryParams && Object.values(queryParams).some((v) => v !== undefined && v !== "" && v !== false)
    );
    if (hasQueryParams) {
      const cacheKey = JSON.stringify(queryParams);
      const now = Date.now();
      const cached = !forceRefresh ? this.allShopProductsQueryCacheMap.get(cacheKey) : undefined;
      if (cached && cached.expiresAt > now) {
        return cached.data;
      }
      if (!forceRefresh) {
        const pending = this.inFlightAllShopProductsMap.get(cacheKey);
        if (pending) return pending;
      }
      const reqPromise = (async () => {
        try {
          const response = await axios.get(`/product/allproducts`, { params: queryParams });
          if (this.allShopProductsQueryCacheMap.size >= 25) {
            const oldest = this.allShopProductsQueryCacheMap.keys().next().value;
            if (oldest !== undefined) this.allShopProductsQueryCacheMap.delete(oldest);
          }
          this.allShopProductsQueryCacheMap.set(cacheKey, {
            data: response.data,
            expiresAt: Date.now() + 2 * 60 * 1000,
          });
          return response.data;
        } catch (err: any) {
          return Promise.reject(err?.response?.data || err.message);
        } finally {
          this.inFlightAllShopProductsMap.delete(cacheKey);
        }
      })();
      this.inFlightAllShopProductsMap.set(cacheKey, reqPromise);
      return reqPromise;
    }
    if (!forceRefresh && this.allShopProductsCache) {
      return this.allShopProductsCache;
    }
    if (!forceRefresh && this.inFlightAllShopProductsPromise) {
      return this.inFlightAllShopProductsPromise;
    }
    this.inFlightAllShopProductsPromise = (async () => {
      try {
        const response = await axios.get(`/product/allproducts`);
        this.allShopProductsCache = response.data;
        return response.data;
      } catch (err: any) {
        return Promise.reject(err?.response?.data || err.message);
      } finally {
        this.inFlightAllShopProductsPromise = null;
      }
    })();
    return this.inFlightAllShopProductsPromise;
  };

  getProductById = async (id: string, forceRefresh = false) => {
    const cached = !forceRefresh ? this.productByIdCacheMap.get(id) : undefined;
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    const existing = this.inFlightProductByIdMap.get(id);
    if (existing) return existing;

    const req = (async () => {
      try {
        const response = await axios.get(`/product/${id}`);
        if (this.productByIdCacheMap.size >= 50) {
          const oldest = this.productByIdCacheMap.keys().next().value;
          if (oldest !== undefined) this.productByIdCacheMap.delete(oldest);
        }
        const entry = { data: response.data, expiresAt: Date.now() + 30 * 1000 };
        this.productByIdCacheMap.set(id, entry);
        return response.data;
      } catch (err: any) {
        return Promise.reject(err?.response?.data || err.message);
      } finally {
        this.inFlightProductByIdMap.delete(id);
      }
    })();

    this.inFlightProductByIdMap.set(id, req);
    return req;
  };

  createProduct = async (sendData: any) => {
    try {
      const response = await axios.post(`/product/create`, sendData);
      this.clearProductCaches();
      return response.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    }
  };

  getShopProducts = async (sendData: any, forceRefresh: boolean = false) => {
    return this.getAllProducts(sendData, forceRefresh);
  };

  deleteProduct = async (id: string) => {
    try {
      const response = await axios.delete(`/product/delete/${id}`);
      this.clearProductCaches();
      return response.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    }
  };

  updateProduct = async (id: string, sendData: any) => {
    try {
      const response = await axios.put(`/product/update/${id}`, sendData);
      this.clearProductCaches();
      return response.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    }
  };

  searchGlobalProducts = async (sendData: any) => {
    try {
      const response = await axios.post(`/product/search`, sendData);
      return response.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    }
  };

  getProductStats = async (companyId?: string) => {
    try {
      const params = companyId && companyId !== "all" ? { company: companyId } : {};
      const response = await axios.get("/product/stats", { params });
      return response.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    }
  };

  getAllProducts = async (sendData: any, forceRefresh: boolean = false) => {
    const currentPayload = JSON.stringify(sendData);

    const cached = !forceRefresh ? this.productsCacheMap.get(currentPayload) : undefined;
    if (cached) {
      return cached;
    }

    if (!forceRefresh) {
      const pending = this.inFlightProductsMap.get(currentPayload);
      if (pending) return pending;
    }

    const requestPromise = (async () => {
      try {
        const response = await axios.post(`/product`, sendData);
        this.lastProductsPayload = currentPayload;
        this.productsCache = response.data;
        if (this.productsCacheMap.size >= 20) {
          const oldestKey = this.productsCacheMap.keys().next().value;
          if (oldestKey !== undefined) this.productsCacheMap.delete(oldestKey);
        }
        this.productsCacheMap.set(currentPayload, response.data);
        return response.data;
      } catch (err: any) {
        return Promise.reject(err?.response?.data || err.message);
      } finally {
        this.inFlightProductsMap.delete(currentPayload);
      }
    })();

    this.inFlightProductsMap.set(currentPayload, requestPromise);
    return requestPromise;
  };

  trackActivity = (payload: {
    action: "view" | "search" | "cart" | "wishlist" | "purchase";
    productId?: string;
    categoryId?: string;
    searchQuery?: string;
  }) => {
    axios.post("/product/track-activity", payload).catch(() => {});
  };

  getProductFilterFacets = async (categories?: string[]) => {
    const serialized =
      categories && categories.length > 0
        ? categories.some((c) => c.includes(","))
          ? JSON.stringify(categories)
          : categories.join(",")
        : "";
    const cacheKey = serialized || "__all__";
    const now = Date.now();
    const cached = this.filterFacetsCacheMap.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return cached.data;
    }
    const pending = this.filterFacetsInFlightMap.get(cacheKey);
    if (pending) return pending;

    const reqPromise = (async () => {
      try {
        const response = await axios.get(`/product/filters`, {
          params: serialized ? { categories: serialized } : undefined,
        });
        const data = response.data?.data || { categories: [], brands: [] };
        if (this.filterFacetsCacheMap.size >= 25) {
          const oldest = this.filterFacetsCacheMap.keys().next().value;
          if (oldest !== undefined) this.filterFacetsCacheMap.delete(oldest);
        }
        this.filterFacetsCacheMap.set(cacheKey, {
          data,
          expiresAt: Date.now() + 2 * 60 * 1000,
        });
        return data;
      } catch {
        return { categories: [], brands: [] };
      } finally {
        this.filterFacetsInFlightMap.delete(cacheKey);
      }
    })();

    this.filterFacetsInFlightMap.set(cacheKey, reqPromise);
    return reqPromise;
  };

  private recommendedInFlightMap = new Map<string, Promise<any[]>>();

  getRecommendedProducts = async (
    limit = 20,
    mode: "deals" | "top_rated" | "discovery" | "default" = "default"
  ) => {
    const cacheKey = `${mode}:${limit}`;
    const now = Date.now();
    const cached = this.recommendedCacheMap.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return cached.data;
    }
    const pending = this.recommendedInFlightMap.get(cacheKey);
    if (pending) return pending;

    const reqPromise = (async () => {
      try {
        const response = await axios.get(`/product/recommended`, {
          params: {
            limit,
            ...(mode !== "default" ? { mode } : {}),
            ...(this.followVersion > 0 ? { v: this.followVersion } : {}),
          },
        });
        const data = response.data?.data || [];
        if (Array.isArray(data) && data.length > 0) {
          if (this.recommendedCacheMap.size >= 12) {
            const oldest = this.recommendedCacheMap.keys().next().value;
            if (oldest !== undefined) this.recommendedCacheMap.delete(oldest);
          }
          this.recommendedCacheMap.set(cacheKey, {
            data,
            expiresAt: Date.now() + 60 * 1000,
          });
        }
        return data;
      } catch {
        return [];
      } finally {
        this.recommendedInFlightMap.delete(cacheKey);
      }
    })();

    this.recommendedInFlightMap.set(cacheKey, reqPromise);
    return reqPromise;
  };

  getFollowedShopDeals = async (limit = 18, dealsOnly = true) => {
    const cacheKey = `${dealsOnly}:${limit}`;
    const now = Date.now();
    const cached = this.followedDealsCacheMap.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return cached.data;
    }
    const pending = this.followedDealsInFlightMap.get(cacheKey);
    if (pending) return pending;

    const reqPromise = (async () => {
      try {
        const response = await axios.get(`/product/followed-deals`, {
          params: {
            limit,
            dealsOnly,
            ...(this.followVersion > 0 ? { v: this.followVersion } : {}),
          },
        });
        const data = response.data?.data || [];
        if (Array.isArray(data) && data.length > 0) {
          if (this.followedDealsCacheMap.size >= 12) {
            const oldest = this.followedDealsCacheMap.keys().next().value;
            if (oldest !== undefined) this.followedDealsCacheMap.delete(oldest);
          }
          this.followedDealsCacheMap.set(cacheKey, {
            data,
            expiresAt: Date.now() + 60 * 1000,
          });
        }
        return data;
      } catch {
        return [];
      } finally {
        this.followedDealsInFlightMap.delete(cacheKey);
      }
    })();

    this.followedDealsInFlightMap.set(cacheKey, reqPromise);
    return reqPromise;
  };

  isShopFollowed = (companyId?: string | null): boolean => {
    if (!companyId) return false;
    return this.followedShopIds.includes(String(companyId));
  };

  getShopFollowStatus = async (companyId: string) => {
    if (!companyId) return { following: false, followerCount: 0 };
    try {
      const res = await axios.get(`/company/${companyId}/follow-status`);
      const payload = res.data?.data || {};
      const following = Boolean(payload.following);
      const followerCount = Math.max(0, Number(payload.followerCount || 0));
      if (following && !this.followedShopIds.includes(companyId)) {
        this.followedShopIds = [...this.followedShopIds, companyId];
      } else if (!following && this.followedShopIds.includes(companyId)) {
        this.followedShopIds = this.followedShopIds.filter((id) => id !== companyId);
      }
      return { following, followerCount };
    } catch {
      return { following: false, followerCount: 0 };
    }
  };

  toggleFollowShop = async (companyId: string) => {
    const res = await axios.post(`/company/${companyId}/follow`);
    const payload = res.data?.data || {};
    const following = Boolean(payload.following);
    const followerCount = Math.max(0, Number(payload.followerCount || 0));

    if (following) {
      if (!this.followedShopIds.includes(companyId)) {
        this.followedShopIds = [companyId, ...this.followedShopIds];
      }
    } else {
      this.followedShopIds = this.followedShopIds.filter((id) => id !== companyId);
    }

    if (Array.isArray(this.shop?.data)) {
      this.shop.data = this.shop.data.map((s: any) =>
        String(s?._id) === String(companyId)
          ? { ...s, isFollowing: following, followerCount }
          : s
      );
    }

    // Clear recommendation & shop caches so feed reflects followed shop immediately
    this.followVersion += 1;
    this.recommendedCacheMap.clear();
    this.followedDealsCacheMap.clear();
    this.shopsCacheMap.clear();
    this.shopsCache = null;

    return { following, followerCount };
  };

  getFollowedShops = async (page = 1, limit = 20) => {
    this.followedShopsLoading = true;
    try {
      const res = await axios.get(`/company/followed/list`, {
        params: { page, limit },
      });
      const data = res.data?.data || {};
      const ids = Array.isArray(data.followedIds) ? data.followedIds.map(String) : [];
      if (page === 1 && ids.length >= 0) {
        this.followedShopIds = ids;
      }
      return data;
    } catch {
      return { companies: [], followedIds: [] };
    } finally {
      this.followedShopsLoading = false;
    }
  };
}

export const shopStore = new ShopStore();
