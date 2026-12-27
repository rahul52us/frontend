import { makeAutoObservable, runInAction } from "mobx";
import axios from "axios";

class CategoryStore {
    categories: any[] = [];
    tableCategories: any[] = [];
    topCategories: any[] = [];
    topLoading: boolean = false;
    loading: boolean = false;
    tableLoading: boolean = false;
    totalCategories: number = 0;
    activeCategories: number = 0;
    rootCategories: number = 0;
    filterReadyCategories: number = 0;
    currentPage: number = 1;
    totalPages: number = 1;
    limit: number = 10;
    categoriesCache: any = null;
    lastCategoriesPayload: string | null = null;
    private categoriesCacheMap = new Map<string, any>();
    private inFlightCategoriesMap = new Map<string, Promise<any>>();
    private inFlightTopPromise: Promise<any> | null = null;
    private topLimitFetched: number = 0;

    constructor() {
        makeAutoObservable(this);
    }

    private clearCategoriesCache() {
        this.categoriesCache = null;
        this.lastCategoriesPayload = null;
        this.categoriesCacheMap.clear();
        this.topLimitFetched = 0;
    }

    getAllCategories = async (params: any = {}, forceRefresh: boolean = false) => {
        const currentPayload = JSON.stringify(params);
        const isPaginated = Boolean(params.page || params.limit);

        const cachedResponse = !forceRefresh ? this.categoriesCacheMap.get(currentPayload) : undefined;
        if (cachedResponse) {
            const cachedList = Array.isArray(cachedResponse?.data) ? cachedResponse.data : [];
            runInAction(() => {
                if (isPaginated) {
                    this.tableCategories = cachedList;
                } else {
                    this.categories = cachedList;
                }
                this.totalCategories = cachedResponse.pagination?.totalCategories ?? cachedList.length;
                this.activeCategories = cachedResponse.stats?.activeCategories ?? this.activeCategories;
                this.rootCategories = cachedResponse.stats?.rootCategories ?? this.rootCategories;
                this.filterReadyCategories = cachedResponse.stats?.filterReadyCategories ?? this.filterReadyCategories;
                this.currentPage = cachedResponse.pagination?.currentPage ?? 1;
                this.totalPages = cachedResponse.pagination?.totalPages ?? 1;
                this.limit = cachedResponse.pagination?.limit ?? 10;
            });
            return cachedResponse;
        }

        // Deduplicate simultaneous identical requests accurately by payload key
        if (!forceRefresh) {
            const pending = this.inFlightCategoriesMap.get(currentPayload);
            if (pending) return pending;
        }

        if (isPaginated) {
            this.tableLoading = true;
        } else {
            this.loading = true;
        }

        const requestPromise = (async () => {
            try {
                const response = await axios.get("/category", { params });
                runInAction(() => {
                    if (response.data.status === "success") {
                        this.lastCategoriesPayload = currentPayload;
                        if (isPaginated) {
                            this.tableCategories = response.data.data;
                            this.currentPage = response.data.pagination?.currentPage ?? (params.page ? Number(params.page) : 1);
                            this.totalPages = response.data.pagination?.totalPages ?? 1;
                            this.limit = response.data.pagination?.limit ?? (params.limit ? Number(params.limit) : 10);
                        } else {
                            this.categories = response.data.data;
                        }
                        this.totalCategories = response.data.pagination?.totalCategories ?? response.data.data.length;
                        this.activeCategories = response.data.stats?.activeCategories ?? response.data.data.filter((c: any) => c.isActive).length;
                        this.rootCategories = response.data.stats?.rootCategories ?? response.data.data.filter((c: any) => !c.parent).length;
                        this.filterReadyCategories = response.data.stats?.filterReadyCategories ?? response.data.data.filter((c: any) => (c.filterConfig || []).length > 0).length;
                        this.categoriesCache = response.data;
                        if (this.categoriesCacheMap.size >= 15) {
                            const oldestKey = this.categoriesCacheMap.keys().next().value;
                            if (oldestKey !== undefined) this.categoriesCacheMap.delete(oldestKey);
                        }
                        this.categoriesCacheMap.set(currentPayload, response.data);
                    }
                });
                return response.data;
            } catch (error: any) {
                // eslint-disable-next-line no-console
                console.error("Error fetching categories:", error);
                return error.response?.data || { status: "error", message: "Failed to fetch categories" };
            } finally {
                runInAction(() => {
                    if (isPaginated) {
                        this.tableLoading = false;
                    } else {
                        this.loading = false;
                    }
                });
                this.inFlightCategoriesMap.delete(currentPayload);
            }
        })();

        this.inFlightCategoriesMap.set(currentPayload, requestPromise);
        return requestPromise;
    };

    createCategory = async (data: FormData) => {
        this.loading = true;
        try {
            const response = await axios.post("/category", data, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            });
            if (response.data.status === "success") {
                const lastPaginatedParams = this.lastCategoriesPayload
                    ? (() => {
                          try {
                              const parsed = JSON.parse(this.lastCategoriesPayload);
                              return parsed?.page || parsed?.limit ? parsed : null;
                          } catch {
                              return null;
                          }
                      })()
                    : null;
                runInAction(() => {
                    this.clearCategoriesCache();
                });
                await Promise.all([
                    this.getAllCategories({}, true),
                    lastPaginatedParams
                        ? this.getAllCategories(lastPaginatedParams, true)
                        : Promise.resolve(),
                ]);
            }
            return response.data;
        } catch (error: any) {
            // eslint-disable-next-line no-console
            console.error("Error creating category:", error);
            return error.response?.data || { status: "error", message: "Failed to create category" };
        } finally {
            runInAction(() => {
                this.loading = false;
            });
        }
    };

    updateCategory = async (id: string, data: FormData) => {
        this.loading = true;
        try {
            const response = await axios.put(`/category/${id}`, data, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            });
            if (response.data.status === "success") {
                const lastPaginatedParams = this.lastCategoriesPayload
                    ? (() => {
                          try {
                              const parsed = JSON.parse(this.lastCategoriesPayload);
                              return parsed?.page || parsed?.limit ? parsed : null;
                          } catch {
                              return null;
                          }
                      })()
                    : null;
                runInAction(() => {
                    this.clearCategoriesCache();
                });
                await Promise.all([
                    this.getAllCategories({}, true),
                    lastPaginatedParams
                        ? this.getAllCategories(lastPaginatedParams, true)
                        : Promise.resolve(),
                ]);
            }
            return response.data;
        } catch (error: any) {
            // eslint-disable-next-line no-console
            console.error("Error updating category:", error);
            return error.response?.data || { status: "error", message: "Failed to update category" };
        } finally {
            runInAction(() => {
                this.loading = false;
            });
        }
    };

    getTopCategories = async (limit: number = 10, forceRefresh: boolean = false) => {
        if (!forceRefresh && this.topLimitFetched >= limit && this.topCategories.length > 0) {
            return { status: "success", data: this.topCategories.slice(0, limit) };
        }

        if (!forceRefresh && this.inFlightTopPromise) {
            return this.inFlightTopPromise;
        }

        this.topLoading = true;
        this.inFlightTopPromise = (async () => {
            try {
                const response = await axios.get("/category/top", { params: { limit } });
                runInAction(() => {
                    if (response.data.status === "success") {
                        this.topCategories = response.data.data;
                        this.topLimitFetched = Math.max(this.topLimitFetched, limit);
                    }
                });
                return response.data;
            } catch (error: any) {
                // eslint-disable-next-line no-console
                console.error("Error fetching top categories:", error);
                return error.response?.data || { status: "error", message: "Failed to fetch top categories" };
            } finally {
                runInAction(() => {
                    this.topLoading = false;
                });
                this.inFlightTopPromise = null;
            }
        })();

        return this.inFlightTopPromise;
    };

    searchRootCategories = async (search: string = "", page: number = 1, limit: number = 20) => {
        try {
            const params: any = {
                parent: "null",
                isActive: true,
                page,
                limit,
            };
            if (search.trim()) {
                params.search = search.trim();
            }
            const response = await axios.get("/category", { params });
            return response.data;
        } catch (error: any) {
            // eslint-disable-next-line no-console
            console.error("Error searching root categories:", error);
            return error.response?.data || { status: "error", message: "Failed to search root categories", data: [] };
        }
    };

    deleteCategory = async (id: string) => {
        this.loading = true;
        try {
            const response = await axios.delete(`/category/${id}`);
            runInAction(() => {
                if (response.data.status === "success") {
                    const deleted =
                        this.categories.find((c) => c._id === id) ||
                        this.tableCategories.find((c) => c._id === id);
                    this.categories = this.categories.filter((c) => c._id !== id);
                    this.tableCategories = this.tableCategories.filter((c) => c._id !== id);
                    if (deleted) {
                        this.totalCategories = Math.max(0, this.totalCategories - 1);
                        if (deleted.isActive) {
                            this.activeCategories = Math.max(0, this.activeCategories - 1);
                        }
                        if (!deleted.parent) {
                            this.rootCategories = Math.max(0, this.rootCategories - 1);
                        }
                    }
                    this.clearCategoriesCache();
                }
            });
            return response.data;
        } catch (error: any) {
            // eslint-disable-next-line no-console
            console.error("Error deleting category:", error);
            return error.response?.data || { status: "error", message: "Failed to delete category" };
        } finally {
            runInAction(() => {
                this.loading = false;
            });
        }
    };

    seedCatalog = async (reset: boolean = false) => {
        this.loading = true;
        try {
            const response = await axios.post("/category/seed-catalog", { reset });
            if (response.data.status === "success") {
                this.clearCategoriesCache();
                await this.getAllCategories({}, true);
            }
            return response.data;
        } catch (error: any) {
            // eslint-disable-next-line no-console
            console.error("Error seeding category catalog:", error);
            return error.response?.data || { status: "error", message: "Failed to seed category catalog" };
        } finally {
            runInAction(() => {
                this.loading = false;
            });
        }
    };

    getSellerAllowedCategories = async () => {
        try {
            const response = await axios.get("/category/seller/allowed");
            if (response.data?.status === "success" && Array.isArray(response.data.data)) {
                runInAction(() => {
                    this.categories = response.data.data;
                });
            }
            return response.data;
        } catch (error: any) {
            // eslint-disable-next-line no-console
            console.error("Error fetching seller allowed categories:", error);
            return null;
        }
    };
}

const categoryStore = new CategoryStore();
export default categoryStore;
