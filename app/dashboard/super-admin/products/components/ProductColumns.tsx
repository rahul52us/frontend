import { HStack, Box, Image, Text, Badge } from "@chakra-ui/react";

export const ProductColumns = [
    {
        headerName: "Product",
        key: "name",
        type: "component",
        metaData: {
            component: (row: any) => (
                <HStack spacing={3} align="center">
                    <Box boxSize="44px" borderRadius="10px" overflow="hidden" flexShrink={0} bg="blackAlpha.200">
                        {row.images && row.images[0] ? (
                            <Image src={row.images[0]} alt={row.name} w="100%" h="100%" objectFit="cover" />
                        ) : (
                            <Box w="100%" h="100%" bg="whiteAlpha.100" />
                        )}
                    </Box>
                    <Box minW={0}>
                        <Text fontWeight="600" fontSize="sm" color="var(--merchant-text, #ffffff)" noOfLines={1} title={row.name}>
                            {row.name}
                        </Text>
                        <HStack spacing={1.5} align="center">
                            <Text fontSize="xs" color="var(--merchant-text-muted, #94a3b8)" noOfLines={1}>
                                {row.company?.name || (typeof row.company === "string" ? row.company : "Direct Store")}
                            </Text>
                            {row.deliveryBy === "seller" && (
                                <Badge colorScheme="teal" variant="subtle" borderRadius="full" px={1.5} fontSize="9px">
                                    Self-Delivery
                                </Badge>
                            )}
                        </HStack>
                    </Box>
                </HStack>
            ),
        },
        props: {
            column: { minW: "260px" }
        }
    },
    {
        headerName: "Category",
        key: "category",
        type: "component",
        metaData: {
            component: (row: any) => (
                <Box>
                    <Text fontWeight="600" fontSize="sm" color="var(--merchant-text, #ffffff)">
                        {row.category?.name || "General"}
                    </Text>
                    {row.subCategories && row.subCategories.length > 0 && (
                        <Text fontSize="xs" color="var(--merchant-text-muted, #94a3b8)">
                            {row.subCategories.map((sub: any) => sub.name || sub).slice(0, 2).join(", ")}
                        </Text>
                    )}
                </Box>
            )
        }
    },
    {
        headerName: "Stock",
        key: "stock",
        type: "component",
        metaData: {
            component: (row: any) => {
                const rawStock = row.stock ?? row.quantity;
                const stock = rawStock !== undefined && rawStock !== null ? Number(rawStock) : undefined;
                const isOutOfStock = stock !== undefined && Number.isFinite(stock) && stock <= 0;
                const isLow = stock !== undefined && Number.isFinite(stock) && stock > 0 && stock <= 5;
                const waitingCount = Number(row.stockAlertWaitingCount || 0);

                return (
                    <HStack spacing={1.5} flexWrap="wrap">
                        <Badge
                            colorScheme={isOutOfStock ? "red" : isLow ? "orange" : "green"}
                            variant="subtle"
                            borderRadius="full"
                            px={2.5}
                            py={0.5}
                            fontSize="xs"
                            fontWeight="700"
                        >
                            {isOutOfStock ? "Out of Stock" : isLow ? `Only ${stock} left` : `In Stock (${stock ?? 0})`}
                        </Badge>
                        {isOutOfStock && waitingCount > 0 && (
                            <Badge
                                colorScheme="purple"
                                variant="solid"
                                borderRadius="full"
                                px={2}
                                py={0.5}
                                fontSize="10px"
                                fontWeight="700"
                                title={`${waitingCount} buyer(s) requested back-in-stock alert`}
                            >
                                {waitingCount} Waiting
                            </Badge>
                        )}
                    </HStack>
                );
            }
        }
    },
    {
        headerName: "Price",
        key: "price",
        type: "component",
        metaData: {
            component: (row: any) => {
                const base = Number(row.price) || 0;
                const disc = Number(row.discountPrice) || 0;
                const mrp = Number(row.mrp) || 0;
                const hasDisc = disc > 0 && disc < base;
                const selling = hasDisc ? disc : base;
                const strike = hasDisc ? base : mrp;
                return (
                    <HStack align="baseline" spacing={1.5}>
                        <Text fontWeight="700" fontSize="sm" color="var(--merchant-text, #ffffff)">
                            ₹{selling.toLocaleString("en-IN")}
                        </Text>
                        {strike > selling && (
                            <Text as="s" fontSize="xs" color="var(--merchant-text-muted, #94a3b8)">
                                ₹{strike.toLocaleString("en-IN")}
                            </Text>
                        )}
                    </HStack>
                );
            }
        }
    },
    {
        headerName: "Action",
        key: "action",
        type: "table-actions",
        props: {
            isSticky: true,
            width: "130px",
        }
    }
];

export default ProductColumns;
