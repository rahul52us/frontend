"use client"
import { IconButton, useToast, Box, Image, Text } from "@chakra-ui/react";
import { useCallback } from "react";
import { FiHeart } from "react-icons/fi";
import { observer } from "mobx-react-lite";
import stores from "../../../../store/stores";

const extractThumbUrl = (val: any): string => {
    if (!val) return "";
    if (typeof val === "string") return val;
    return val.url || val.src || "";
};

const WishlistToastCard = ({ name, displayImage }: { name: string; displayImage: string }) => (
    <Box
        p={4}
        bg="white"
        _dark={{ bg: "gray.800" }}
        boxShadow="2xl"
        borderRadius="2xl"
        borderLeft="6px solid"
        borderColor="green.400"
        display="flex"
        alignItems="center"
        gap={5}
        minW="320px"
        maxW="420px"
        overflow="hidden"
    >
        {displayImage && (
            <Image
                src={displayImage}
                alt={name}
                boxSize="56px"
                objectFit="cover"
                borderRadius="xl"
                border="2px solid white"
                boxShadow="md"
            />
        )}
        <Box flex="1" minW={0}>
            <Text color="gray.900" _dark={{ color: "gray.100" }} fontWeight="bold" fontSize="md" mb={0.5}>
                Added to Favorites
            </Text>
            <Text color="gray.600" _dark={{ color: "gray.300" }} fontSize="sm" noOfLines={1} fontWeight="medium">
                {name}
            </Text>
        </Box>
        <FiHeart fill="#e53e3e" color="#e53e3e" size={24} style={{ flexShrink: 0 }} />
    </Box>
);

const ProductLikeButton = observer(({ product }: { product: any }) => {
    const { auth: authStore } = stores;
    const toast = useToast();
    const productId = product?._id;
    const name = product?.name || product?.title || "Product";
    const displayImage = extractThumbUrl(product?.image) || extractThumbUrl(product?.images?.[0]);
    const isLiked = Boolean(productId && authStore.wishlist?.some((p: any) => p?._id === productId));

    const handleLike = useCallback(async (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();

        if (!productId) return;

        if (!authStore.user) {
            toast({
                title: "Please login to like products",
                status: "warning",
                duration: 3000,
                isClosable: true,
            });
            return;
        }

        try {
            const res = await authStore.toggleLikeProduct(productId);
            const likedNow =
                typeof res?.data?.liked === "boolean" ? res.data.liked : !isLiked;

            if (likedNow) {
                toast({
                    position: "bottom",
                    duration: 3500,
                    isClosable: true,
                    render: () => <WishlistToastCard name={name} displayImage={displayImage} />,
                });
            }
        } catch {
            toast({
                title: "Failed to toggle like",
                status: "error",
                duration: 3000,
                isClosable: true,
            });
        }
    }, [authStore, displayImage, isLiked, name, productId, toast]);

    if (!productId) {
        return null;
    }

    return (
        <IconButton
            aria-label="Add to wishlist"
            icon={<FiHeart fill={isLiked ? "red" : "none"} color={isLiked ? "red" : "currentColor"} />}
            size="sm"
            borderRadius="full"
            bg="white"
            color={isLiked ? "red.500" : "gray.700"}
            border="1px solid"
            borderColor="gray.200"
            _hover={{ bg: "gray.50", color: "red.500" }}
            onClick={handleLike}
        />
    );
});

export default ProductLikeButton;
