import { Suspense, memo } from "react";
import CategoryClient from "./CategoryClient";
import { Box, SimpleGrid, Skeleton, SkeletonText } from "@chakra-ui/react";

const CategoryLoadingSkeleton = memo(() => (
  <Box py={{ base: 4, md: 6 }} px={{ base: 3, sm: 5, md: 8 }} minH="80vh" w="full">
    <Skeleton h="18px" w="160px" mb={6} rounded="md" />
    <Box mb={6}>
      <Skeleton h="32px" w="220px" mb={2} rounded="md" />
      <Skeleton h="16px" w="300px" rounded="md" />
    </Box>
    <SimpleGrid columns={{ base: 2, sm: 3, md: 4, lg: 5, xl: 6 }} spacing={{ base: 3, md: 4 }}>
      {[...Array(12)].map((_, i) => (
        <Box key={i} rounded="2xl" overflow="hidden" borderWidth="1px" borderColor="whiteAlpha.100" p={2}>
          <Skeleton h={{ base: "120px", md: "140px" }} rounded="xl" mb={3} />
          <SkeletonText noOfLines={2} skeletonHeight="12px" mx="auto" w="75%" />
        </Box>
      ))}
    </SimpleGrid>
  </Box>
));
CategoryLoadingSkeleton.displayName = "CategoryLoadingSkeleton";

const CategoryPage = memo(() => {
  return (
    <Suspense fallback={<CategoryLoadingSkeleton />}>
      <CategoryClient />
    </Suspense>
  );
});

CategoryPage.displayName = "CategoryPage";

export default CategoryPage;
