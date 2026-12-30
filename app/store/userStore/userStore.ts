import { makeAutoObservable, runInAction } from "mobx";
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
      runInAction(() => {
        this.userSettings = this.userSettings || {};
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
}

export const userStore = new UserStore();
