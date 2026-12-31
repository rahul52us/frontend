import { useState, useEffect } from "react";
import { useDisclosure } from "@chakra-ui/react";
import stores from "../../../../store/stores";
import * as Yup from "yup";
import { DEFAULT_LOW_STOCK_THRESHOLD } from "../../../products/utils/stockThreshold";
import { buildStockPayload } from "../../../products/utils/skuForm";



const ProductSchema = Yup.object().shape({
    name: Yup.string().required("Product Name is required"),
    category: Yup.string().required("Category is required"),
    subCategories: Yup.array().of(Yup.string().required("Subcategory is required")),
    price: Yup.number()
        .required("Price is required")
        .positive("Price must be positive"),
    description: Yup.string().optional(),
    stock: Yup.number()
        .required("Stock level is required")
        .integer("Stock must be an integer")
        .min(0, "Stock cannot be negative"),
    lowStockThreshold: Yup.number()
        .required("Low stock threshold is required")
        .integer("Low stock threshold must be an integer")
        .min(1, "Low stock threshold must be at least 1"),
    brand: Yup.string().optional(),
    sku: Yup.string().optional(),
    weight: Yup.string().optional(),
    productDetails: Yup.array().of(
        Yup.object().shape({
            key: Yup.string().required("Key is required"),
            value: Yup.string().required("Value is required"),
        })
    ),
    information: Yup.array().of(
        Yup.object().shape({
            key: Yup.string().required("Key is required"),
            value: Yup.string().required("Value is required"),
        })
    ),
    images: Yup.array().min(1, "At least one image is required"),
    offers: Yup.array().of(Yup.object()).optional(),
});

export const useProductEdit = (onRefresh: () => void) => {
    const { shopStore, auth, categoryStore } = stores;
    const { isOpen: isEditOpen, onOpen: onEditOpen, onClose: onEditClose } = useDisclosure();
    const [editProduct, setEditProduct] = useState<any>(null);

    // Fetch categories on mount
    const [categories, setCategories] = useState<any[]>([]);

    useEffect(() => {
        const loadCategories = async () => {
            const res = await categoryStore.getAllCategories();
            if (res?.data) {
                setCategories(res.data);
            }
        };
        loadCategories();
    }, [categoryStore]);

    const handleEditClick = (row: any) => {
        setEditProduct(row);
        onEditOpen();
    };

    const initialValues = editProduct
        ? {
            ...editProduct,
            images: editProduct.images || [],
            productDetails: Array.isArray(editProduct.productDetails)
                ? editProduct.productDetails
                : editProduct.productDetails && typeof editProduct.productDetails === "object"
                ? Object.entries(editProduct.productDetails).map(
                    ([key, value]) => ({ key, value })
                  )
                : [],
            category: typeof editProduct.category === 'object' ? editProduct.category?._id : editProduct.category,
            subCategories: Array.isArray(editProduct.subCategories)
                ? editProduct.subCategories.map((sub: any) => typeof sub === 'object' ? sub._id : sub)
                : [],
            information: Array.isArray(editProduct.information)
                ? editProduct.information
                : editProduct.information && typeof editProduct.information === "object"
                ? Object.entries(editProduct.information).map(
                    ([key, value]) => ({ key, value })
                  )
                : [],
            isAdmin: true, // Super Admin is always admin
            variants: editProduct.variants || [],
            skus: editProduct.skus || [],
            hasSkuStock: (editProduct.skus || []).length > 0,
            discountPrice: editProduct.discountPrice ?? "",
            price: editProduct.price ?? "",
            stock: editProduct.stock ?? 0,
            lowStockThreshold: editProduct.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD,
            taxRate: editProduct.taxRate ?? 18,
            offers: editProduct.offers || []
        }
        : {
            name: "",
            description: "",
            sku: "",
            category: "",
            price: "",
            stock: 0,
            lowStockThreshold: DEFAULT_LOW_STOCK_THRESHOLD,
            brand: "",
            weight: "",
            productDetails: [],
            information: [],
            images: [],
            subCategories: [],
            isAdmin: true, // Super Admin is always admin
            variants: [],
            skus: [],
            hasSkuStock: false,
            offers: []
        };

    const handleSubmit = async (values: any, actions: any) => {
        try {
            const cleanImages = values.images.map((img: any) => {
                if (!img?.buffer) return img;
                const rest = Object.fromEntries(
                    Object.entries(img).filter(([key]) => key !== "preview")
                );
                return rest;
            });

            const payload = {
                ...values,
                ...buildStockPayload(values, editProduct),
                discountPrice:
                    values.discountPrice === "" || values.discountPrice === null || values.discountPrice === undefined
                        ? null
                        : Number(values.discountPrice),
                images: cleanImages,
            };

            if (editProduct) {
                await shopStore.updateProduct(editProduct._id, payload);
                auth.openNotification({
                    title: "Success",
                    message: "Product updated successfully",
                    type: "success",
                    image: typeof cleanImages[0] === 'string' ? cleanImages[0] : cleanImages[0]?.preview || cleanImages[0]?.url
                });
                onRefresh();
                onEditClose();
                setEditProduct(null);
                actions.resetForm();
            }
        } catch (error: any) {
            auth.openNotification({
                title: "Error",
                message: error?.message || "Failed to update product",
                type: "error",
            });
        } finally {
            actions.setSubmitting(false);
        }
    };

    const handleClose = () => {
        onEditClose();
        setEditProduct(null);
    }

    return {
        isEditOpen,
        onEditClose: handleClose,
        editProduct,
        handleEditClick,
        handleSubmit,
        initialValues,
        ProductSchema,
        activeCategories: categories
    };
};
