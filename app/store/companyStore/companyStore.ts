import { makeAutoObservable, runInAction } from "mobx";
import axios from "axios";
import { authStore } from "../authStore/authStore";

class CompanyStores {
  therapist: any = {
    loading: false,
    data: [],
    page: 1
  }
  companyDetails: any = {}
  userSettings: any = {};
  userPreferences: any = {};
  isLoading: boolean = false;
  error: string | null = null;
  shopsCache: any = null;
  lastShopsPayload: string | null = null;
  shopsInflightPromise: Promise<any> | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  fetchCompanyDetails = async () => {
    this.isLoading = true;
    try {
      const response = await axios.get("/user/settings");
      this.userSettings = response.data?.settings || {};
    } catch (err: any) {
      this.error = err?.response?.data?.message || "Failed to fetch settings.";
      throw err;
    } finally {
      this.isLoading = false;
    }
  };

  updateCompanyDetails = async (payload: any) => {
    this.isLoading = true;
    try {
      const response = await axios.put(`/company/${payload._id}`, {
        ...payload,
        company: payload?._id
      });
      return response;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    } finally {
      this.isLoading = false;
    }
  };

  createCompany = async (payload: any) => {
    this.isLoading = true;
    try {
      const response = await axios.post("/company/create", payload);
      const createdCompany = response.data?.data || null;
      // Update local auth state immediately so seller-only dashboard tabs use the new shop.
      runInAction(() => {
        if (authStore.user) {
          authStore.user.type = 'seller';
          authStore.user.company = createdCompany;
        }
        authStore.company = createdCompany;
      });
      // Refresh full auth payload so all consumers get the same shape from the server.
      await authStore.fetchUser();
      return response;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    } finally {
      this.isLoading = false;
    }
  };

  checkCompanyNameAvailability = async (name: string) => {
    try {
      const response = await axios.post("/company/check-name", { name });
      return response.data?.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    }
  };

  getPageContent = (name: string) => {
    if (Object.keys(this.companyDetails || {}).length) {
      const dt = this.companyDetails.details?.filter((it: any) => it.name === name)
      if (dt?.length > 0) {
        return dt[0]?.fields || {}
      }
      else {
        return {}
      }
    }
  }

  getCompanyDetails = async () => {
    const companyId = typeof authStore.company === "string" ? authStore.company : authStore.company?._id;
    if (!companyId) return;
    this.isLoading = true;
    try {
      const response = await axios.get(`/company/id/${companyId}`);
      this.companyDetails = response.data?.data
      return response;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    } finally {
      this.isLoading = false;
    }
  };

  getAllShops = async (payload: any, forceRefresh: boolean = false) => {
    const currentPayload = JSON.stringify(payload);

    if (!forceRefresh && this.shopsCache && this.lastShopsPayload === currentPayload) {
      return this.shopsCache;
    }

    if (!forceRefresh && this.shopsInflightPromise && this.lastShopsPayload === currentPayload) {
      return this.shopsInflightPromise;
    }

    runInAction(() => {
      this.isLoading = true;
    });
    const inflight = (async () => {
      try {
        const response = await axios.post(`/company`, payload);
        runInAction(() => {
          this.shopsCache = response.data;
          this.lastShopsPayload = currentPayload;
        });
        return response.data;
      } catch (err: any) {
        return Promise.reject(err?.response?.data || err.message);
      } finally {
        runInAction(() => {
          this.isLoading = false;
        });
        this.shopsInflightPromise = null;
      }
    })();
    this.shopsInflightPromise = inflight;

    return inflight;
  };

  getShopStats = async () => {
    try {
      const response = await axios.get("/company/stats");
      return response.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    }
  };

  getDashboardSummary = async (companyId: string) => {
    this.isLoading = true;
    try {
      const response = await axios.get(`/company/${companyId}/dashboard-summary`);
      return response.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    } finally {
      this.isLoading = false;
    }
  };

  getSuperAdminDashboardSummary = async () => {
    this.isLoading = true;
    try {
      const response = await axios.get("/company/super-admin/dashboard-summary");
      return response.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    } finally {
      this.isLoading = false;
    }
  };

  deleteShop = async (id: string) => {
    this.isLoading = true;
    try {
      const response = await axios.delete(`/company/${id}`);
      this.shopsCache = null; // Invalidate cache
      this.lastShopsPayload = null;
      return response.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    } finally {
      this.isLoading = false;
    }
  };

  updateShop = async (id: string, payload: any) => {
    this.isLoading = true;
    try {
      const response = await axios.put(`/company/${id}`, payload);
      this.shopsCache = null; // Invalidate cache
      this.lastShopsPayload = null;
      return response.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    } finally {
      this.isLoading = false;
    }
  };

  reviewShop = async (id: string, payload: any) => {
    this.isLoading = true;
    try {
      const response = await axios.patch(`/company/${id}/review`, payload);
      this.shopsCache = null;
      this.lastShopsPayload = null;
      return response.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    } finally {
      this.isLoading = false;
    }
  };
}

export const CompanyStore = new CompanyStores();
