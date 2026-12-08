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
    private inFlightCategoriesPromise: Promise<any> | null = null;
    private inFlightTopPromise: Promise<any> | null = null;

    constructor() {
        makeAutoObservable(this);
    }

    getAllCategories = async (params: any = {}, forceRefresh: boolean = false) => {
        const currentPayload = JSON.stringify(params);
        const isPaginated = Boolean(params.page || params.limit);

        if (!forceRefresh && this.categoriesCache && this.lastCategoriesPayload === currentPayload) {
            const cachedList = Array.isArray(this.categoriesCache?.data) ? this.categoriesCache.data : [];
            runInAction(() => {
                if (isPaginated) {
                    this.tableCategories = cachedList;
                } else {
                    this.categories = cachedList;
                }
                this.totalCategories = this.categoriesCache.pagination?.totalCategories ?? cachedList.length;
                this.activeCategories = this.categoriesCache.stats?.activeCategories ?? this.activeCategories;
                this.rootCategories = this.categoriesCache.stats?.rootCategories ?? this.rootCategories;
                this.filterReadyCategories = this.categoriesCache.stats?.filterReadyCategories ?? this.filterReadyCategories;
                this.currentPage = this.categoriesCache.pagination?.currentPage ?? 1;
                this.totalPages = this.categoriesCache.pagination?.totalPages ?? 1;
                this.limit = this.categoriesCache.pagination?.limit ?? 10;
            });
            return this.categoriesCache;
        }

        // Deduplicate simultaneous identical requests
        if (!forceRefresh && this.inFlightCategoriesPromise && this.lastCategoriesPayload === currentPayload) {
            return this.inFlightCategoriesPromise;
        }

        if (isPaginated) {
            this.tableLoading = true;
        } else {
            this.loading = true;
        }

        this.inFlightCategoriesPromise = (async () => {
            try {
                const response = await axios.get("/category", { params });
                runInAction(() => {
                    if (response.data.status === "success") {
                        this.lastCategoriesPayload = currentPayload;
                        if (isPaginated) {
                            this.tableCategories = response.data.data;
                        } else {
                            this.categories = response.data.data;
                        }
                        this.totalCategories = response.data.pagination?.totalCategories ?? response.data.data.length;
                        this.activeCategories = response.data.stats?.activeCategories ?? response.data.data.filter((c: any) => c.isActive).length;
                        this.rootCategories = response.data.stats?.rootCategories ?? response.data.data.filter((c: any) => !c.parent).length;
                        this.filterReadyCategories = response.data.stats?.filterReadyCategories ?? response.data.data.filter((c: any) => (c.filterConfig || []).length > 0).length;
                        this.currentPage = response.data.pagination?.currentPage ?? (params.page ? Number(params.page) : 1);
                        this.totalPages = response.data.pagination?.totalPages ?? 1;
                        this.limit = response.data.pagination?.limit ?? (params.limit ? Number(params.limit) : 10);
                        this.categoriesCache = response.data;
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
                this.inFlightCategoriesPromise = null;
            }
        })();

        return this.inFlightCategoriesPromise;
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
                runInAction(() => {
                    this.categoriesCache = null; // Invalidate cache
                    this.lastCategoriesPayload = null;
                });
                await this.getAllCategories({}, true);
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
                runInAction(() => {
                    this.categoriesCache = null; // Invalidate cache
                    this.lastCategoriesPayload = null;
                });
                await this.getAllCategories({}, true);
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
        if (!forceRefresh && this.topCategories.length >= limit) {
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
                    this.categories = this.categories.filter((c) => c._id !== id);
                    this.categoriesCache = null; // Invalidate cache
                    this.lastCategoriesPayload = null;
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
            runInAction(() => {
                if (response.data.status === "success") {
                    this.categoriesCache = null; // Invalidate cache
                    this.lastCategoriesPayload = null;
                    this.getAllCategories({}, true);
                }
            });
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
}

const categoryStore = new CategoryStore();
export default categoryStore;
