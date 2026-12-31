// stores/authStore.ts
import { makeAutoObservable, runInAction } from "mobx";
import axios from "axios";
import { AUTH_TOKEN, BACKEND_URL, USER_SESSION_DATA } from "../../config/utils/variables";
import stores from "../stores";
import { markLoadFailed, markLoadSucceeded } from "../../utils/loadStatus";

interface Notification {
  title?: string;
  message: string;
  type?: "success" | "error" | "info" | "warning";
  placement?: string;
  action?: any;
  duration?: number;
  image?: string;
}

class AuthStore {
  user: any = null;
  token: string | null = null;
  addresses: any[] = [];
  isLoading: boolean = false; // Top level addresses
  error: string | null = null;
  notification: Notification | null = null;
  company: any = null
  wishlist: any[] = [];
  guestLocation: any = null;
  private inFlightUserPromise: Promise<void> | null = null;

  setGuestLocation = (location: any) => {
    this.guestLocation = location;
    if (typeof window !== "undefined" && location) {
      try {
        localStorage.setItem("guest_delivery_location", JSON.stringify(location));
      } catch {
        // ignore storage quota errors
      }
    }
  };


  constructor() {
    makeAutoObservable(this);
    axios.defaults.baseURL = BACKEND_URL
    axios.defaults.timeout = 30000;
    axios.defaults.headers["Content-Type"] = "application/json";

    // Attach token automatically for all requests (fast in-memory lookup first)
    axios.interceptors.request.use(
      (config) => {
        if (typeof window !== "undefined") {
          const token = this.token || localStorage.getItem(AUTH_TOKEN);
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    axios.interceptors.response.use(
      (response) => {
        markLoadSucceeded(response.config);
        return response;
      },
      (error) => {
        markLoadFailed(error);
        const requestUrl = String(error?.config?.url || "");
        const isAuthChallengeEndpoint =
          requestUrl.includes("/auth/login") ||
          requestUrl.includes("/auth/admin/signup") ||
          requestUrl.includes("/auth/logout");
        const hasSessionToken = Boolean(
          this.token || (typeof window !== "undefined" && localStorage.getItem(AUTH_TOKEN))
        );

        if (error.response && error.response.status === 401 && !isAuthChallengeEndpoint && hasSessionToken) {
          this.logout(true); // Logout on 401 only when an authenticated session existed
        }
        return Promise.reject(error);
      }
    );

    if (typeof window !== "undefined") {
      this.initializeUser();
    }
  }

  // Initialize User Session
  initializeUser = async () => {
    if (typeof window !== "undefined") {  // ✅ Prevent SSR errors
      const savedToken = localStorage.getItem(AUTH_TOKEN);
      if (savedToken) {
        this.token = savedToken;
        await this.fetchUser();
      }
    }
  };

  changePassword = async (_sendData?: any) => {
    void _sendData;
    return Promise.reject({
      message: "Password change is not supported for OTP-based authentication.",
    });
  };

  doLogout = () => {
    this.logout();
  };

  clearLocalStorage = () => {
    if (typeof window === "undefined") return;
    localStorage.removeItem(AUTH_TOKEN as string);
    localStorage.removeItem("app_last_role");
    sessionStorage.removeItem(USER_SESSION_DATA!);
  };

  openNotification = (data: {
    title?: string;
    message: string;
    type?: "success" | "error" | "info" | "warning";
    placement?: string;
    action?: any;
    duration?: number;
    image?: string;
  }) => {
    const type = data.type || "success";
    const defaultTitleMap: Record<string, string> = {
      success: "Success",
      error: "Error",
      info: "Info",
      warning: "Warning",
    };

    this.notification = {
      title: data.title || defaultTitleMap[type] || "Notification",
      message: data.message,
      type,
      placement: data.placement ? data.placement : "bottom",
      action: data.action ? data.action : null,
      duration: data.duration,
      image: data.image,
    };
  };

  notifySuccess = (message: string, options: Partial<Notification> = {}) => {
    this.openNotification({
      ...options,
      message,
      type: "success",
    });
  };

  notifyError = (message: string, options: Partial<Notification> = {}) => {
    this.openNotification({
      ...options,
      message,
      type: "error",
    });
  };

  notifyInfo = (message: string, options: Partial<Notification> = {}) => {
    this.openNotification({
      ...options,
      message,
      type: "info",
    });
  };

  notifyWarning = (message: string, options: Partial<Notification> = {}) => {
    this.openNotification({
      ...options,
      message,
      type: "warning",
    });
  };

  closeNotication = () => {
    this.notification = null;
  };

  // Register user
  checkSignupPhoneAvailability = async (phone: string) => {
    this.isLoading = true;
    try {
      const response = await axios.post("/auth/admin/signup/check-phone", { phone });
      return response?.data?.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    } finally {
      this.isLoading = false;
    }
  };

  register = async (payload: any) => {
    this.isLoading = true;
    try {
      const response = await axios.post("/auth/admin/signup", payload);
      return response?.data?.data
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    } finally {
      this.isLoading = false;
    }
  };

  verifyRegisterOtp = async (payload: any) => {
    this.isLoading = true;
    try {
      const response = await axios.post("/auth/admin/signup/verify", payload);
      this.token = response?.data?.data?.authorization_token;

      if (this.token && typeof window !== "undefined") {
        localStorage.setItem(AUTH_TOKEN, this.token);
        await stores.cartStore.syncCart().catch(() => {});
        await this.fetchUser();
      }

      return response?.data?.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    } finally {
      this.isLoading = false;
    }
  };

  // Login user
  login = async (payload: any) => {
    this.isLoading = true;
    try {
      const response = await axios.post("/auth/login", payload);
      return response?.data?.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    } finally {
      this.isLoading = false;
    }
  };

  verifyLoginOtp = async (payload: any) => {
    this.isLoading = true;
    try {
      const response = await axios.post("/auth/login/verify", payload);
      this.token = response?.data?.data?.authorization_token;

      if (this.token && typeof window !== "undefined") {
        localStorage.setItem(AUTH_TOKEN, this.token);
        await stores.cartStore.syncCart().catch(() => {});
        await this.fetchUser();
      }

      return response?.data?.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    } finally {
      this.isLoading = false;
    }
  };


  // Fetch User Info (deduplicated against simultaneous calls)
  fetchUser = async () => {
    if (!this.token) return;
    if (this.inFlightUserPromise) return this.inFlightUserPromise;

    this.inFlightUserPromise = (async () => {
      try {
        const response = await axios.post("/auth/me");
        if (!this.token) return;

        this.user = response.data?.data;
        this.company = this.user?.company;

        const isSuperAdmin =
          this.user?.type === "superAdmin" ||
          this.user?.role === "superAdmin" ||
          (Array.isArray(this.user?.role) && this.user.role.includes("superAdmin"));
        if (!isSuperAdmin) {
          void stores.cartStore.fetchCart().catch(() => {});
          void this.fetchWishlist().catch(() => {});
        }
      } catch (err: any) {
        this.error = err?.response?.data?.message || "Failed to fetch user info.";
      } finally {
        this.inFlightUserPromise = null;
      }
    })();

    return this.inFlightUserPromise;
  };

  getCompanyUsers = async (_sendData: any = {}) => {
    try {
      return this.user ? [{ user: this.user }] : [];
    } catch (err: any) {
      return [];
    }
  };

  toggleLikeProduct = async (productId: string) => {
    try {
      const { data } = await axios.post("/user/like", { productId });
      axios.post("/product/track-activity", {
        action: "wishlist",
        productId,
      }).catch(() => {});
      await this.fetchWishlist();

      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  fetchWishlist = async () => {
    try {
      const { data } = await axios.get("/user/wishlist");
      this.wishlist = data.data;
      return data.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  // Logout user
  logout = (skipServerRevoke = false) => {
    const activeToken =
      this.token ||
      (typeof window !== "undefined" ? localStorage.getItem(AUTH_TOKEN as string) : null);
    if (activeToken && !skipServerRevoke) {
      void axios
        .post(
          "/auth/logout",
          // Stops push notifications for this account on this device only
          { fcmToken: (typeof window !== "undefined" && localStorage.getItem("fcm_token")) || undefined },
          { headers: { Authorization: `Bearer ${activeToken}` } }
        )
        .catch(() => {});
    }
    // Clear in-memory cart before removing AUTH_TOKEN so guest_cart is not wiped
    stores.cartStore.clearCart();
    stores.notificationStore?.dispose?.();
    if (stores.orderStore) {
      stores.orderStore.companyOrders = [];
    }

    this.token = null;
    this.user = null;
    this.company = null;
    this.addresses = [];
    this.wishlist = [];
    this.guestLocation = null;
    this.error = null;

    this.clearLocalStorage();
  };
  // Address Management
  addAddress = async (addressData: any) => {
    try {
      const { data } = await axios.post("/user/address/add", addressData);
      runInAction(() => {
        if (data?.data?.isDefault) {
          this.addresses = this.addresses.map((addr: any) => ({ ...addr, isDefault: false }));
        }
        this.addresses.push(data.data);
        if (this.user) {
          if (!this.user.addresses) this.user.addresses = [];
          if (data?.data?.isDefault) {
            this.user.addresses = this.user.addresses.map((addr: any) =>
              typeof addr === "object" ? { ...addr, isDefault: false } : addr
            );
            this.user.defaultAddress = data.data;
          }
          this.user.addresses.push(data.data);
        }
      });
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  fetchAddresses = async () => {
    try {
      const { data } = await axios.get("/user/address");
      this.addresses = data.data;
      if (this.user) {
        this.user.addresses = data.data;
      }
      return data.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };
  updateAddress = async (addressId: string, addressData: any) => {
    try {
      const { data } = await axios.put(`/user/address/${addressId}`, addressData);
      await this.fetchAddresses(); // Refresh
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  deleteAddress = async (addressId: string) => {
    try {
      const { data } = await axios.delete(`/user/address/${addressId}`);
      await this.fetchAddresses(); // Refresh
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  setDefaultAddress = async (addressId: string) => {
    try {
      const { data } = await axios.put(`/user/address/set-default/${addressId}`);
      if (data?.data?.addresses) {
        this.addresses = data.data.addresses;
        if (this.user) {
          this.user.addresses = data.data.addresses;
          this.user.defaultAddress = data.data.activeAddress;
          if (data.data.activeAddress) {
            this.user.location = {
              type: "Point",
              coordinates: data.data.activeAddress.location?.coordinates,
              address: [data.data.activeAddress.addressLine1, data.data.activeAddress.addressLine2].filter(Boolean).join(", "),
              city: data.data.activeAddress.city,
              state: data.data.activeAddress.state,
              postalCode: data.data.activeAddress.postalCode,
            };
          }
        }
      }
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  updateCurrentLocation = async (locationData: {
    coordinates?: [number, number];
    address?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    area?: string;
  }) => {
    // For guest users (not logged in), store location locally without calling auth API
    if (!this.user) {
      this.setGuestLocation(locationData);
      return { status: "success", data: { location: locationData } };
    }

    try {
      const { data } = await axios.put("/user/location/update-current", locationData);
      if (data?.data) {
        if (this.user) {
          if (data.data.location) this.user.location = data.data.location;
          if (data.data.activeAddress) this.user.defaultAddress = data.data.activeAddress;
          if (data.data.addresses) {
            this.addresses = data.data.addresses;
            this.user.addresses = data.data.addresses;
          }
        }
      }
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  updateProfile = async (profileData: {
    name?: string;
    phone?: string;
    email?: string;
    alternatePhone?: string;
    alternateEmail?: string;
    socialLinks?: Record<string, any>;
  }) => {
    try {
      const { data } = await axios.put("/user/profile", profileData);
      runInAction(() => {
        if (this.user) {
          if (profileData.name) this.user.name = profileData.name;
          if (profileData.phone) this.user.phone = profileData.phone;
          if (profileData.email) this.user.email = profileData.email;
          if (profileData.alternatePhone !== undefined) this.user.alternatePhone = profileData.alternatePhone;
          if (profileData.alternateEmail !== undefined) this.user.alternateEmail = profileData.alternateEmail;
          if (profileData.socialLinks) {
            this.user.socialLinks = {
              ...(this.user.socialLinks || {}),
              ...profileData.socialLinks,
            };
          }
        }
      });
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };
}

export const authStore = new AuthStore();
