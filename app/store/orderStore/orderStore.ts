import axios from "axios";
import { action, makeAutoObservable, observable } from "mobx";

class OrderStore {
  userAddedItems: any = {
    users: {},
    totalItems: 0,
  };

  companyOrders: any[] = [];
  isLoading: boolean = false;
  statusCounts: Record<string, number> = {
    all: 0,
    created: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  };
  summary: any = {
    revenueTotal: 0,
  };
  filters: any = {
    search: "",
    status: "",
    date: { startDate: null, endDate: null },
    minAmount: "",
    maxAmount: "",
    paymentMethod: "",
    fulfillmentMode: "",
    slotId: ""
  };

  pagination: any = {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  };

  constructor() {
    makeAutoObservable(this, {
      userAddedItems: observable,
      setUserAddedItems: action,
      companyOrders: observable,
      statusCounts: observable,
      summary: observable,
      fetchCompanyOrders: action,
      updateOrderStatus: action,
      updateOrderItemStatus: action,
      filters: observable,
      pagination: observable,
      setFilter: action,
      setPage: action,
      resetFilters: action
    });
  }

  setFilter = (key: string, value: any) => {
    this.filters[key] = value;
    this.pagination.page = 1;
  };

  setPage = (page: number) => {
    this.pagination.page = page;
  };

  resetFilters = () => {
    this.filters = {
      search: "",
      status: "",
      date: { startDate: null, endDate: null },
      minAmount: "",
      maxAmount: "",
      paymentMethod: "",
      fulfillmentMode: "",
      slotId: "",
    };
    this.pagination.page = 1;
  };

  private abortController: AbortController | null = null;

  fetchCompanyOrders = async (companyId: string) => {
    if (this.abortController) {
      this.abortController.abort();
    }
    const controller = new AbortController();
    this.abortController = controller;

    this.isLoading = true;
    try {
      const params = {
        ...this.filters,
        startDate: this.filters.date?.startDate ? new Date(this.filters.date.startDate).toISOString() : undefined,
        endDate: this.filters.date?.endDate ? new Date(this.filters.date.endDate).toISOString() : undefined,
        page: this.pagination.page,
        limit: this.pagination.limit
      };

      // Remove complex objects from params to avoid serialization issues if any
      delete params.date;

      const { data } = await axios.get(`/order/company/${companyId}`, {
        params,
        signal: controller.signal
      });

      if (data.success) {
        if (data.data.orders) {
          this.companyOrders = data.data.orders;
          this.pagination.total = data.data.total;
          this.pagination.totalPages = data.data.totalPages;
          this.pagination.page = data.data.page;
          this.statusCounts = data.data.statusCounts || this.statusCounts;
          this.summary = data.data.summary || this.summary;
        } else {
          this.companyOrders = data.data;
        }
      }
      return data;
    } catch (err: any) {
      if (axios.isCancel(err)) {
        return; // Ignore cancellation errors
      }
      return Promise.reject(err?.response?.data || err);
    } finally {
      if (this.abortController === controller) {
        this.isLoading = false;
        this.abortController = null;
      }
    }
  };

  updateOrderStatus = async (orderId: string, status: string, reason?: string, pickupCode?: string) => {
    try {
      const { data } = await axios.post(`/order/update-status`, {
        orderId,
        status,
        ...(reason ? { reason } : {}),
        ...(pickupCode ? { pickupCode } : {}),
      });
      if (data.success) {
        const orderIndex = this.companyOrders.findIndex((o) => o._id === orderId);
        if (orderIndex > -1) {
          const existingOrder = this.companyOrders[orderIndex];
          const updatedOrder = data.data || {};
          const nextStatus = updatedOrder.orderStatus || status;
          const prevStatus = existingOrder.orderStatus;
          if (prevStatus && nextStatus && prevStatus !== nextStatus) {
            if (typeof this.statusCounts?.[prevStatus] === "number") {
              this.statusCounts[prevStatus] = Math.max(0, this.statusCounts[prevStatus] - 1);
            }
            if (typeof this.statusCounts?.[nextStatus] === "number") {
              this.statusCounts[nextStatus] = this.statusCounts[nextStatus] + 1;
            }
          }
          this.companyOrders[orderIndex] = {
            ...existingOrder,
            orderStatus: nextStatus,
            paymentStatus: updatedOrder.paymentStatus || existingOrder.paymentStatus,
            paymentDetails: updatedOrder.paymentDetails || existingOrder.paymentDetails,
            refundDetails: updatedOrder.refundDetails || existingOrder.refundDetails,
            fulfillments: updatedOrder.fulfillments || existingOrder.fulfillments,
            cancelReason: updatedOrder.cancelReason || existingOrder.cancelReason,
            cancelledAt: updatedOrder.cancelledAt || existingOrder.cancelledAt,
            statusHistory: updatedOrder.statusHistory || existingOrder.statusHistory,
            deliveredAt: updatedOrder.deliveredAt || existingOrder.deliveredAt,
            updatedAt: updatedOrder.updatedAt || existingOrder.updatedAt,
          };
          this.companyOrders = [...this.companyOrders];
        }
      }
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  /** Records that the shop handed the money of a returned cash order back to the buyer. */
  settleCodRefund = async (orderId: string, mode: "cash" | "upi" | "bank", reference?: string) => {
    try {
      const { data } = await axios.post(`/order/settle-cod-refund`, {
        orderId,
        mode,
        ...(reference ? { reference } : {}),
      });
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  retryOrderRefund = async (orderId: string) => {
    try {
      const { data } = await axios.post(`/order/retry-refund`, { orderId });
      if (data.success && data.data) {
        const orderIndex = this.companyOrders.findIndex((o) => o._id === orderId);
        if (orderIndex > -1) {
          const existingOrder = this.companyOrders[orderIndex];
          this.companyOrders[orderIndex] = {
            ...existingOrder,
            paymentStatus: data.data.paymentStatus || existingOrder.paymentStatus,
            refundDetails: data.data.refundDetails || existingOrder.refundDetails,
          };
          this.companyOrders = [...this.companyOrders];
        }
      }
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  cancelOrderByBuyer = async (orderId: string, reason: string) => {
    try {
      const { data } = await axios.post(`/order/cancel`, { orderId, reason });
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  updateOrderItemStatus = async (orderId: string, itemId: string, status: string, reason?: string, pickupCode?: string) => {
    try {
      const { data } = await axios.post(`/order/update-item-status`, {
        orderId,
        itemId,
        status,
        ...(reason ? { reason } : {}),
        ...(pickupCode ? { pickupCode } : {}),
      });
      if (data.success) {
        const orderIndex = this.companyOrders.findIndex((o) => o._id === orderId);
        if (orderIndex > -1) {
          const order = this.companyOrders[orderIndex];
          const updatedOrder = data.data || {};
          const updatedFulfillments = (order.fulfillments || []).map((f: any) => {
            if (f.id === itemId || f.item_id === itemId) {
              const matchingFulfillment = updatedOrder.fulfillments?.find(
                (next: any) => next.id === f.id || next.item_id === f.item_id,
              );
              return { ...f, status: matchingFulfillment?.status || status };
            }
            return f;
          });
          const nextStatus = updatedOrder.orderStatus || order.orderStatus;
          const prevStatus = order.orderStatus;
          if (prevStatus && nextStatus && prevStatus !== nextStatus) {
            if (typeof this.statusCounts?.[prevStatus] === "number") {
              this.statusCounts[prevStatus] = Math.max(0, this.statusCounts[prevStatus] - 1);
            }
            if (typeof this.statusCounts?.[nextStatus] === "number") {
              this.statusCounts[nextStatus] = this.statusCounts[nextStatus] + 1;
            }
          }
          this.companyOrders[orderIndex] = {
            ...order,
            orderStatus: nextStatus,
            paymentStatus: updatedOrder.paymentStatus || order.paymentStatus,
            refundDetails: updatedOrder.refundDetails || order.refundDetails,
            cancelReason: updatedOrder.cancelReason || order.cancelReason,
            cancelledAt: updatedOrder.cancelledAt || order.cancelledAt,
            deliveredAt: updatedOrder.deliveredAt || order.deliveredAt,
            fulfillments: updatedFulfillments,
            statusHistory: updatedOrder.statusHistory || order.statusHistory,
            updatedAt: updatedOrder.updatedAt || order.updatedAt,
          };
          this.companyOrders = [...this.companyOrders];
        }
      }
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
    ;
  }

  getTotalCounts = (users: any) => {
    let totalCount = 0;

    Object.keys(users).forEach((userId) => {
      const userCart = users[userId];

      if (userCart && typeof userCart === "object") {
        totalCount += Object.keys(userCart).length;
      }
    });
    this.userAddedItems.totalItems = totalCount;
  };

  setUserAddedItems = (
    type: any,
    item: any,
    action: "add" | "remove" | "removeAll",
    user: any,
    TotalNoOfQuantities: number = 1
  ) => {
    try {
      const userId = user.username;
      if (!this.userAddedItems.users[userId]) {
        this.userAddedItems.users[userId] = {};
      }

      if (action === "add") {
        if (TotalNoOfQuantities && TotalNoOfQuantities > 0) {
          if (!this.userAddedItems.users[userId][item._id]) {
            // Add new item with the specified quantity
            this.userAddedItems.users[userId][item._id] = {
              ...item,
              TotalNoOfQuantities: TotalNoOfQuantities,
            };
          } else {
            // Update the quantity of an existing item
            this.userAddedItems.users[userId][item._id].TotalNoOfQuantities +=
              TotalNoOfQuantities;
          }

          this.getTotalCounts(this.userAddedItems.users);
        } else {
        }
      } else if (action === "remove" || action === "removeAll") {
        // Check for "remove" or "removeAll"
        if (this.userAddedItems.users[userId][item._id]) {
          if (action === "remove") {
            // Handle partial removal
            if (TotalNoOfQuantities && TotalNoOfQuantities > 0) {
              this.userAddedItems.users[userId][item._id].TotalNoOfQuantities -=
                TotalNoOfQuantities;
            } else {
              this.userAddedItems.users[userId][item._id].TotalNoOfQuantities -= 1;
            }

            this.getTotalCounts(this.userAddedItems.users);

            // Remove the item if quantities drop to zero or below
            if (
              this.userAddedItems.users[userId][item._id].TotalNoOfQuantities <= 0
            ) {
              delete this.userAddedItems.users[userId][item._id];
              this.getTotalCounts(this.userAddedItems.users);
            }
          } else if (action === "removeAll") {
            // Handle complete removal
            delete this.userAddedItems.users[userId][item._id];
            this.getTotalCounts(this.userAddedItems.users);
          }
        }
      }
    } catch ({ }) {
    }
  };

  initializeOrder = async (payload: any) => {
    try {
      const { data } = await axios.post("/order/initialize", payload);
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  confirmOrder = async (payload: any) => {
    try {
      const { data } = await axios.post("/order/confirm", payload);
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };
  fetchMyOrders = async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    startDate?: string;
    endDate?: string;
  }) => {
    try {
      const { data } = await axios.get("/order/my-orders", { params });
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  createPaymentOrder = async (payload: any) => {
    try {
      const { data } = await axios.post("/order/create-payment", payload);
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  verifyPayment = async (payload: any) => {
    try {
      const { data } = await axios.post("/order/verify-payment", payload);
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  requestOrderReturn = async (
    orderId: string,
    reason: string,
    requestType: "return" | "replacement" = "return",
    proofImages: string[] = []
  ) => {
    try {
      const { data } = await axios.post("/order/return", {
        orderId,
        reason,
        requestType,
        proofImages,
      });
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  reviewOrderReturn = async (
    orderId: string,
    decision: "approve" | "reject",
    note?: string,
    courier?: { courierName?: string; awbNumber?: string; trackingUrl?: string }
  ) => {
    try {
      const { data } = await axios.post("/order/review-return", {
        orderId,
        decision,
        ...(note ? { note } : {}),
        ...(courier?.courierName ? { courierName: courier.courierName } : {}),
        ...(courier?.awbNumber ? { awbNumber: courier.awbNumber } : {}),
        ...(courier?.trackingUrl ? { trackingUrl: courier.trackingUrl } : {}),
      });
      if (data.success && data.data) {
        const orderIndex = this.companyOrders.findIndex((o) => o._id === orderId);
        if (orderIndex > -1) {
          this.companyOrders[orderIndex] = {
            ...this.companyOrders[orderIndex],
            orderStatus: data.data.orderStatus,
            returnRequest: data.data.returnRequest,
            statusHistory: data.data.statusHistory || this.companyOrders[orderIndex].statusHistory,
            updatedAt: data.data.updatedAt || this.companyOrders[orderIndex].updatedAt,
          };
          this.companyOrders = [...this.companyOrders];
        }
      }
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };
}

export const orderStore = new OrderStore()
