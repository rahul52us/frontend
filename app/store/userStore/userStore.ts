import { makeAutoObservable, runInAction } from "mobx";
import axios from "axios";
import { authStore } from "../authStore/authStore";
class UserStore {
  therapist: any = {
    loading : false,
    data : [],
    totalPages : 1
  }
  userSettings: any = {};
  userPreferences: any = {};
  isLoading: boolean = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  fetchUserSettings = async () => {
    runInAction(() => {
      this.isLoading = true;
    });
    try {
      const response = await axios.get("/user/settings");
      runInAction(() => {
        this.userSettings = response.data?.settings || {};
      });
    } catch (err: any) {
      runInAction(() => {
        this.error = err?.response?.data?.message || "Failed to fetch settings.";
      });
      throw err;
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  };

  createUser = async (payload: any) => {
    runInAction(() => {
      this.isLoading = true;
    });
    try {
      const companyId = typeof authStore.company === "string" ? authStore.company : authStore.company?._id;
      const response = await axios.post("/user/create", {
        ...payload,
        company: companyId,
      });
      return response;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  };

  getAllUsers = async (payload: any) => {
    runInAction(() => {
      this.therapist.loading = true;
    });
    try {
      const companyId = typeof authStore.company === "string" ? authStore.company : authStore.company?._id;
      const response: any = await axios.post("/user", {
        ...payload,
        company: companyId,
      });
      runInAction(() => {
        this.therapist.data = response?.data?.data?.data || [];
        this.therapist.totalPages = response?.data?.data?.totalPages || 1;
      });
      return response;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err.message);
    } finally {
      runInAction(() => {
        this.therapist.loading = false;
      });
    }
  };

  updateUserSettings = async (settings: any) => {
    runInAction(() => {
      this.isLoading = true;
    });
    try {
      const response = await axios.put("/user/settings", settings);
      runInAction(() => {
        this.userSettings = response.data?.settings || {};
      });
    } catch (err: any) {
      runInAction(() => {
        this.error = err?.response?.data?.message || "Failed to update settings.";
      });
      throw err;
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  };

  // Update user preferences
  updateUserPreferences = async (preferences: any) => {
    runInAction(() => {
      this.isLoading = true;
    });
    try {
      const response = await axios.put("/user/preferences", preferences);
      runInAction(() => {
        this.userPreferences = response.data?.preferences || {};
      });
    } catch (err: any) {
      runInAction(() => {
        this.error = err?.response?.data?.message || "Failed to update preferences.";
      });
      throw err;
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  };
}

export const userStore = new UserStore();
