import { makeAutoObservable, runInAction } from "mobx";
import axios from "axios";
import { AUTH_TOKEN } from "../../config/utils/variables";
import { getCartLineKey, getCartProductId } from "../../utils/cartLine";
import { needsVariantChoice, withVariant } from "../../utils/productSkus";

export interface CartItem {
    _id?: string; // Optional for local items
    product: any; // Full product object
    quantity: number;
}

class CartStore {
    cartItems: CartItem[] = [];
    loading: boolean = false;
    error: string | null = null;
    localStorageKey = "guest_cart";
    isCartOpen: boolean = false;
    private hasFetchedCart: boolean = false;
    private lastCartAuthState: boolean = false;
    private inFlightCartPromise: Promise<void> | null = null;

    constructor() {
        makeAutoObservable(this);
    }

    openCart = () => {
        this.isCartOpen = true;
    };

    closeCart = () => {
        this.isCartOpen = false;
    };

    get isLoggedIn() {
        if (typeof window !== "undefined") {
            return !!localStorage.getItem(AUTH_TOKEN);
        }
        return false;
    }

    get totalItems() {
        return this.cartItems.reduce((total, item) => {
            if (!item?.product) return total;
            return total + (Number(item?.quantity || 0) || 0);
        }, 0);
    }

    fetchCart = async (forceRefresh: boolean = false) => {
        const currentlyLoggedIn = this.isLoggedIn;
        if (!forceRefresh && this.hasFetchedCart && this.lastCartAuthState === currentlyLoggedIn) {
            return;
        }
        if (!forceRefresh && this.inFlightCartPromise) {
            return this.inFlightCartPromise;
        }

        this.loading = true;
        this.inFlightCartPromise = (async () => {
            try {
                if (currentlyLoggedIn) {
                    await this.fetchUserCart();
                } else {
                    this.fetchLocalCart();
                }
                this.hasFetchedCart = true;
                this.lastCartAuthState = currentlyLoggedIn;
            } catch (err: any) {
                runInAction(() => {
                    this.error = err.message;
                });
            } finally {
                runInAction(() => {
                    this.loading = false;
                });
                this.inFlightCartPromise = null;
            }
        })();

        return this.inFlightCartPromise;
    };

    fetchLocalCart = () => {
        if (typeof window === "undefined") return;
        try {
            const stored = localStorage.getItem(this.localStorageKey);
            if (stored) {
                const parsed = JSON.parse(stored);
                this.cartItems = Array.isArray(parsed) ? parsed : [];
            } else {
                this.cartItems = [];
            }
        } catch {
            this.cartItems = [];
            localStorage.removeItem(this.localStorageKey);
        }
    };

    fetchUserCart = async () => {
        try {
            const response = await axios.get("/cart");
            const backendCart = response.data?.data;
            runInAction(() => {
                if (backendCart && backendCart.items) {
                    // Map backend items to store format
                    this.cartItems = backendCart.items.map((item: any) => ({
                        product: item.product
                            ? withVariant({ ...item.product, variant: item.variant || undefined }, item.variant)
                            : item.product,
                        quantity: item.quantity
                    }));
                } else {
                    this.cartItems = [];
                }
            });
        } catch (err: any) {
            // Silently fail or log, don't alert on every page load if cart fails
            // eslint-disable-next-line no-console
            console.error(err);
        }
    };

    addToCart = async (product: any, quantity: number = 1) => {
        if (needsVariantChoice(product)) {
            throw new Error("Please open the product and choose an option first.");
        }
        this.loading = true;
        const previousItems = this.cartItems.map((item) => ({ ...item }));
        try {
            if (this.isLoggedIn) {
                this.optimisticAdd(product, quantity);

                const { data } = await axios.post("/cart/add", {
                    product: product._id || product.id,
                    quantity,
                    ...(product?.variant ? { variant: product.variant } : {}),
                });
                if (data?.quantityLimited) {
                    await this.fetchUserCart();
                }
                const catId = typeof product?.category === "string" ? product.category : product?.category?._id;
                axios.post("/product/track-activity", {
                    action: "cart",
                    productId: product._id || product.id,
                    ...(catId ? { categoryId: catId } : {}),
                }).catch(() => {});
            } else {
                this.optimisticAdd(product, quantity);
                this.saveToLocalStorage();
            }
        } catch (err: any) {
            runInAction(() => {
                this.cartItems = previousItems;
                this.error = err?.response?.data?.message || err.message;
            });
            throw err;
        } finally {
            runInAction(() => {
                this.loading = false;
            });
        }
    };

    optimisticAdd = (product: any, quantity: number) => {
        if (!product) return;
        const targetKey = getCartLineKey(product);
        const existingIndex = this.cartItems.findIndex(
            (item) => item?.product && getCartLineKey(item.product) === targetKey
        );

        if (existingIndex > -1) {
            this.cartItems[existingIndex].quantity += quantity;
        } else {
            this.cartItems.push({ product, quantity });
        }
    };

    saveToLocalStorage = () => {
        localStorage.setItem(this.localStorageKey, JSON.stringify(this.cartItems));
    };

    /** `key` is a cart line key; a plain product id also works and picks its first line. */
    private findLine = (key: string) =>
        this.cartItems.find((item) => item?.product && getCartLineKey(item.product) === key) ||
        this.cartItems.find((item) => item?.product && getCartProductId(item.product) === key);

    removeFromCart = async (key: string) => {
        const line = this.findLine(key);
        if (!line) return;
        this.loading = true;
        const previousItems = this.cartItems.map((item) => ({ ...item }));
        try {
            if (this.isLoggedIn) {
                this.optimisticRemove(key);
                await axios.post("/cart/remove", {
                    productId: getCartProductId(line.product),
                    variant: line.product.variant || null,
                });
            } else {
                this.optimisticRemove(key);
                this.saveToLocalStorage();
            }
        } catch (err: any) {
            runInAction(() => {
                this.cartItems = previousItems;
                this.error = err?.response?.data?.message || err.message;
            });
            throw err;
        } finally {
            runInAction(() => {
                this.loading = false;
            });
        }
    }

    optimisticRemove = (key: string) => {
        const line = this.findLine(key);
        this.cartItems = this.cartItems.filter((item) => item?.product && item !== line);
    }

    updateSeqMap = new Map<string, number>();

    /** Resolves to a message when fewer units than asked could be added. */
    updateQuantity = async (key: string, quantity: number): Promise<string | undefined> => {
        const line = this.findLine(key);
        if (!line) return;
        const seq = (this.updateSeqMap.get(key) || 0) + 1;
        this.updateSeqMap.set(key, seq);
        this.loading = true;
        const previousItems = this.cartItems.map((item) => ({ ...item }));
        try {
            if (quantity < 1) {
                await this.removeFromCart(key);
                return;
            }

            if (this.isLoggedIn) {
                this.optimisticUpdate(key, quantity);
                const { data } = await axios.post("/cart/update", {
                    productId: getCartProductId(line.product),
                    quantity,
                    variant: line.product.variant || null,
                });
                if (data?.quantityLimited && this.updateSeqMap.get(key) === seq) {
                    runInAction(() => this.optimisticUpdate(key, Number(data.availableQuantity) || 1));
                    return data.message;
                }
            } else {
                this.optimisticUpdate(key, quantity);
                this.saveToLocalStorage();
            }

        } catch (err: any) {
            if (this.updateSeqMap.get(key) === seq) {
                runInAction(() => {
                    this.cartItems = previousItems;
                    this.error = err?.response?.data?.message || err.message;
                });
            }
            throw err;
        } finally {
            if (this.updateSeqMap.get(key) === seq) {
                runInAction(() => {
                    this.loading = false;
                });
            }
        }
    }

    optimisticUpdate = (key: string, quantity: number) => {
        const item = this.findLine(key);
        if (item) {
            item.quantity = quantity;
        }
    }

    syncCart = async () => {
        if (typeof window === "undefined") return;
        let localItems: any[] = [];
        try {
            localItems = JSON.parse(localStorage.getItem(this.localStorageKey) || "[]");
        } catch {
            // ignore corrupted guest cart
            localStorage.removeItem(this.localStorageKey);
            await this.fetchCart(true);
            return;
        }

        if (Array.isArray(localItems) && localItems.length > 0) {
            const itemsToSync = localItems
                .filter((item: any) => item?.product?._id || item?.product?.id)
                .map((item: any) => ({
                    product: item.product._id || item.product.id,
                    quantity: item.quantity,
                    ...(item.product?.variant ? { variant: item.product.variant } : {}),
                }));

            if (itemsToSync.length > 0) {
                try {
                    await axios.post("/cart/sync", { items: itemsToSync });
                    localStorage.removeItem(this.localStorageKey);
                } catch {
                    // Keep guest_cart intact on transient network/server errors
                }
            } else {
                localStorage.removeItem(this.localStorageKey);
            }
        }
        await this.fetchCart(true);
    };

    clearCart = (syncServer: boolean = false) => {
        const itemsToClear = [...this.cartItems];
        const wasLoggedIn = this.isLoggedIn;
        this.cartItems = [];
        if (!syncServer) {
            this.hasFetchedCart = false;
        }
        if (typeof window !== "undefined" && !wasLoggedIn) {
            localStorage.removeItem(this.localStorageKey);
        }
        if (syncServer && wasLoggedIn && itemsToClear.length > 0) {
            void Promise.allSettled(
                Array.from(new Set(itemsToClear.map((item) => getCartProductId(item?.product)).filter(Boolean)))
                    .map((productId) => axios.post("/cart/remove", { productId }))
            );
        }
    }
}

export const cartStore = new CartStore();
