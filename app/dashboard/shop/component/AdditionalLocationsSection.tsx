import React from "react";
import {
  Badge,
  Box,
  Button,
  Flex,
  IconButton,
  Text,
  VStack,
} from "@chakra-ui/react";
import { FieldArray } from "formik";
import { FaPlus } from "react-icons/fa";
import { FiMap, FiMapPin, FiTrash2 } from "react-icons/fi";
import ShopLocationFields from "../../../component/maps/ShopLocationFields";
import { MerchantSectionCard, useMerchantTone } from "./merchantTheme";

const BranchCard = ({
  index,
  location,
  errors,
  setFieldValue,
  showError,
  remove,
}) => {
  const tone = useMerchantTone("violet");

  return (
    <Box
      border="1px solid"
      borderColor={tone.border}
      borderRadius="24px"
      bg={tone.soft}
      px={{ base: 4, md: 5 }}
      py={{ base: 4, md: 5 }}
    >
      <VStack spacing={5} align="stretch">
        <Flex justify="space-between" align="center">
          <Badge
            px={3}
            py={1.5}
            borderRadius="full"
            bg="rgba(255,255,255,0.78)"
            color={tone.text}
            border="1px solid"
            borderColor={tone.border}
          >
            Branch {index + 1}
          </Badge>
          <IconButton
            aria-label="Remove branch"
            icon={<FiTrash2 />}
            variant="ghost"
            color="var(--dashboard-danger)"
            borderRadius="full"
            _hover={{ bg: "rgba(239, 68, 68, 0.10)" }}
            onClick={() => remove(index)}
          />
        </Flex>

        <ShopLocationFields
          namePrefix={`multipleLocations[${index}]`}
          location={location}
          onChange={(next) => setFieldValue(`multipleLocations[${index}]`, next)}
          error={
            showError && (errors?.address || errors?.city || errors?.state)
              ? "Please pick this branch on the map."
              : undefined
          }
        />
      </VStack>
    </Box>
  );
};

const AdditionalLocationsSection = ({ values, errors, setFieldValue, showError }) => {
  const tone = useMerchantTone("violet");

  return (
    <MerchantSectionCard
      icon={FiMap}
      title="Additional Branches"
      description="Add other outlets or pickup points if you operate from multiple locations."
      tint="violet"
    >
      <FieldArray name="multipleLocations">
        {({ push, remove }) => (
          <VStack spacing={4} align="stretch">
            {values.multipleLocations?.length ? (
              values.multipleLocations.map((location, index) => (
                <BranchCard
                  key={index}
                  index={index}
                  location={location}
                  errors={errors.multipleLocations?.[index]}
                  setFieldValue={setFieldValue}
                  showError={showError}
                  remove={remove}
                />
              ))
            ) : (
              <Box
                border="1px dashed"
                borderColor={tone.border}
                borderRadius="24px"
                bg={tone.soft}
                px={6}
                py={8}
                textAlign="center"
              >
                <Flex justify="center" mb={3}>
                  <Box
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    h="48px"
                    w="48px"
                    borderRadius="full"
                    bg="rgba(255,255,255,0.82)"
                  >
                    <FiMapPin size={22} color={tone.iconColor} />
                  </Box>
                </Flex>
                <Text fontSize="md" fontWeight="700" color="var(--dashboard-text)">
                  No branches yet
                </Text>
                <Text mt={1} fontSize="sm" color="var(--dashboard-text-soft)">
                  Add a branch if you have other pickup points or extra storefronts.
                </Text>
              </Box>
            )}

            <Button
              leftIcon={<FaPlus />}
              variant="outline"
              borderRadius="18px"
              borderStyle="dashed"
              borderColor={tone.border}
              color={tone.text}
              w="full"
              minH="52px"
              bg="transparent"
              _hover={{ bg: tone.soft }}
              onClick={() =>
                push({
                  shopNo: "",
                  address: "",
                  city: "",
                  state: "",
                  postalCode: "",
                  country: "",
                  coordinates: [0, 0],
                })
              }
            >
              Add branch
            </Button>
          </VStack>
        )}
      </FieldArray>
    </MerchantSectionCard>
  );
};

export default AdditionalLocationsSection;
