"use client";

import {
  Avatar,
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Icon,
  Image,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalOverlay,
  Progress,
  SimpleGrid,
  Skeleton,
  Text,
  useColorModeValue,
  VStack,
  Wrap,
  WrapItem,
} from "@chakra-ui/react";
import axios from "axios";
import React, { memo, useEffect, useMemo, useState } from "react";
import { FaStar } from "react-icons/fa";
import { FiCamera, FiCheckCircle, FiMessageSquare } from "react-icons/fi";

interface ReviewItem {
  rating: number;
  review: string;
  reviewImages?: string[];
  ratedAt: string;
  userName: string;
  verifiedPurchase?: boolean;
}

const ProductReviewsSection = memo(({ product }: { product: any }) => {
  const productId = product?._id || product?.productId || product?.id;
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reviewFilter, setReviewFilter] = useState<"all" | "photos" | "5" | "4" | "low">("all");
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [summary, setSummary] = useState<{ average: number; count: number }>({
    average: Number(product?.ratings?.average || 0),
    count: Number(product?.ratings?.count || 0),
  });
  const [loading, setLoading] = useState(false);

  const mutedText = useColorModeValue("gray.500", "gray.400");
  const titleColor = useColorModeValue("gray.900", "white");
  const subCardBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const borderColor = useColorModeValue("gray.200", "gray.700");

  useEffect(() => {
    if (!productId) return;
    let active = true;
    setLoading(true);
    axios
      .get(`/product/${productId}/reviews`, { params: { limit: 12 } })
      .then((res) => {
        if (!active) return;
        const data = res.data?.data || {};
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        if (data.summary) {
          setSummary({
            average: Number(data.summary.average || 0),
            count: Number(data.summary.count || 0),
          });
        }
      })
      .catch(() => {
        if (!active) return;
        setReviews([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId]);

  const starCounts = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) {
      const s = Math.min(5, Math.max(1, Math.round(Number(r.rating || 0))));
      counts[s] = (counts[s] || 0) + 1;
    }
    return counts;
  }, [reviews]);

  const totalBase = Math.max(reviews.length, 1);

  const photoReviewCount = useMemo(
    () => reviews.filter((r) => Array.isArray(r.reviewImages) && r.reviewImages.length > 0).length,
    [reviews]
  );

  const filteredReviews = useMemo(() => {
    if (reviewFilter === "all") return reviews;
    if (reviewFilter === "photos") {
      return reviews.filter((r) => Array.isArray(r.reviewImages) && r.reviewImages.length > 0);
    }
    if (reviewFilter === "5") return reviews.filter((r) => Math.round(r.rating) === 5);
    if (reviewFilter === "4") return reviews.filter((r) => Math.round(r.rating) === 4);
    return reviews.filter((r) => Math.round(r.rating) <= 3);
  }, [reviews, reviewFilter]);

  return (
    <Box w="full">
      <Flex justify="space-between" align="center" mb={4} flexWrap="wrap" gap={2}>
        <HStack spacing={2.5}>
          <Flex
            w="36px"
            h="36px"
            borderRadius="xl"
            bg="orange.50"
            color="orange.500"
            align="center"
            justify="center"
          >
            <Icon as={FiMessageSquare} boxSize={4.5} />
          </Flex>
          <Box>
            <Heading as="h2" fontSize={{ base: "md", md: "lg" }} fontWeight="800" color={titleColor}>
              Customer Reviews & Ratings
            </Heading>
            <Text fontSize="xs" color={mutedText}>
              100% verified buyer feedback
            </Text>
          </Box>
        </HStack>
        {summary.count > 0 && (
          <Badge colorScheme="green" borderRadius="full" px={3} py={1} fontSize="xs" fontWeight="700">
            {summary.count} {summary.count === 1 ? "Rating" : "Ratings"}
          </Badge>
        )}
      </Flex>

      {loading ? (
        <VStack spacing={3} align="stretch">
          <Skeleton h="70px" borderRadius="xl" />
          <Skeleton h="70px" borderRadius="xl" />
        </VStack>
      ) : summary.count === 0 && reviews.length === 0 ? (
        <Flex
          direction="column"
          align="center"
          justify="center"
          py={8}
          px={4}
          borderRadius="xl"
          bg={subCardBg}
          border="1px dashed"
          borderColor={borderColor}
          textAlign="center"
        >
          <Icon as={FaStar} color="orange.300" boxSize={7} mb={2} />
          <Text fontSize="sm" fontWeight="700" color={titleColor}>
            No reviews yet
          </Text>
          <Text fontSize="xs" color={mutedText} mt={0.5} maxW="sm">
            Verified buyers can rate and review this product from their Delivered Orders.
          </Text>
        </Flex>
      ) : (
        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={5} alignItems="start">
          {/* Summary + Star Distribution */}
          <Box
            p={4}
            borderRadius="xl"
            bg={subCardBg}
            border="1px solid"
            borderColor={borderColor}
          >
            <HStack spacing={3} align="center" mb={3}>
              <Text fontSize="3xl" fontWeight="900" color={titleColor} lineHeight="1">
                {summary.average > 0 ? summary.average.toFixed(1) : "0.0"}
              </Text>
              <Box>
                <HStack spacing={0.5} mb={0.5}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Icon
                      key={s}
                      as={FaStar}
                      boxSize={3.5}
                      color={s <= Math.round(summary.average) ? "orange.400" : "gray.300"}
                    />
                  ))}
                </HStack>
                <Text fontSize="xs" color={mutedText} fontWeight="600">
                  Based on {summary.count} verified {summary.count === 1 ? "order" : "orders"}
                </Text>
              </Box>
            </HStack>

            <VStack spacing={1.5} align="stretch">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = starCounts[star] || 0;
                const pct = Math.round((count / totalBase) * 100);
                return (
                  <HStack key={star} spacing={2} fontSize="xs">
                    <Text w="24px" fontWeight="700" color={titleColor}>
                      {star}★
                    </Text>
                    <Progress
                      value={pct}
                      size="xs"
                      flex={1}
                      borderRadius="full"
                      colorScheme={star >= 4 ? "green" : star === 3 ? "orange" : "red"}
                    />
                    <Text w="28px" textAlign="right" color={mutedText} fontWeight="600">
                      {count}
                    </Text>
                  </HStack>
                );
              })}
            </VStack>
          </Box>

          {/* Verified Review Cards */}
          <VStack gridColumn={{ md: "span 2" }} spacing={3} align="stretch">
            <HStack spacing={2} flexWrap="wrap">
              {[
                { key: "all", label: `All (${reviews.length})` },
                ...(photoReviewCount > 0
                  ? [{ key: "photos", label: `With Photos (${photoReviewCount})` }]
                  : []),
                { key: "5", label: "5★" },
                { key: "4", label: "4★" },
                { key: "low", label: "3★ & below" },
              ].map((pill) => {
                const active = reviewFilter === pill.key;
                return (
                  <Button
                    key={pill.key}
                    size="xs"
                    borderRadius="full"
                    variant={active ? "solid" : "outline"}
                    colorScheme={active ? "purple" : "gray"}
                    leftIcon={pill.key === "photos" ? <FiCamera /> : undefined}
                    onClick={() => setReviewFilter(pill.key as any)}
                  >
                    {pill.label}
                  </Button>
                );
              })}
            </HStack>

            {filteredReviews.length === 0 ? (
              <Box
                p={5}
                borderRadius="xl"
                bg={subCardBg}
                border="1px dashed"
                borderColor={borderColor}
                textAlign="center"
              >
                <Text fontSize="xs" color={mutedText}>
                  No reviews match this filter.
                </Text>
              </Box>
            ) : (
              filteredReviews.map((item, idx) => (
                <Box
                  key={`${item.userName}-${idx}`}
                  p={4}
                  borderRadius="xl"
                  bg={subCardBg}
                  border="1px solid"
                  borderColor={borderColor}
                >
                  <Flex justify="space-between" align="center" mb={2} gap={2} flexWrap="wrap">
                    <HStack spacing={2.5}>
                      <Avatar size="xs" name={item.userName} bg="purple.500" color="white" />
                      <Text fontSize="xs" fontWeight="800" color={titleColor}>
                        {item.userName}
                      </Text>
                      {item.verifiedPurchase && (
                        <HStack spacing={1} color="green.600" fontSize="10px" fontWeight="700">
                          <Icon as={FiCheckCircle} boxSize={3} />
                          <Text>Verified Purchase</Text>
                        </HStack>
                      )}
                    </HStack>
                    <HStack spacing={1}>
                      <Badge
                        colorScheme={item.rating >= 4 ? "green" : item.rating === 3 ? "orange" : "red"}
                        borderRadius="md"
                        px={1.5}
                        py={0.5}
                        fontSize="10px"
                        fontWeight="800"
                      >
                        ★ {item.rating}.0
                      </Badge>
                      {item.ratedAt && (
                        <Text fontSize="10px" color={mutedText}>
                          {new Date(item.ratedAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </Text>
                      )}
                    </HStack>
                  </Flex>
                  {item.review ? (
                    <Text fontSize="sm" color={titleColor} lineHeight="tall">
                      {item.review}
                    </Text>
                  ) : !item.reviewImages || item.reviewImages.length === 0 ? (
                    <Text fontSize="xs" color={mutedText} fontStyle="italic">
                      Rated {item.rating} out of 5 stars
                    </Text>
                  ) : null}

                  {Array.isArray(item.reviewImages) && item.reviewImages.length > 0 && (
                    <Wrap spacing={2} mt={3}>
                      {item.reviewImages.map((img, imgIdx) => (
                        <WrapItem key={imgIdx}>
                          <Image
                            src={img}
                            alt={`Customer photo ${imgIdx + 1}`}
                            boxSize="68px"
                            borderRadius="lg"
                            objectFit="cover"
                            border="1px solid"
                            borderColor={borderColor}
                            cursor="pointer"
                            _hover={{ opacity: 0.85, transform: "scale(1.03)" }}
                            transition="all 0.15s ease"
                            onClick={() => setPreviewPhoto(img)}
                          />
                        </WrapItem>
                      ))}
                    </Wrap>
                  )}
                </Box>
              ))
            )}
          </VStack>
        </SimpleGrid>
      )}

      {/* Review Photo Lightbox */}
      <Modal isOpen={Boolean(previewPhoto)} onClose={() => setPreviewPhoto(null)} isCentered size="lg">
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent borderRadius="2xl" overflow="hidden" bg="black">
          <ModalCloseButton color="white" zIndex={2} />
          <ModalBody p={2} display="flex" justifyContent="center" alignItems="center">
            {previewPhoto && (
              <Image
                src={previewPhoto}
                alt="Customer review photo"
                maxH="75vh"
                objectFit="contain"
                borderRadius="xl"
              />
            )}
          </ModalBody>
        </ModalContent>
      </Modal>
    </Box>
  );
});

ProductReviewsSection.displayName = "ProductReviewsSection";

export default ProductReviewsSection;
