"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Box,
  Button,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  HStack,
  Icon,
  NumberDecrementStepper,
  NumberIncrementStepper,
  NumberInput,
  NumberInputField,
  NumberInputStepper,
  SimpleGrid,
  Switch,
  Text,
  useToast,
} from "@chakra-ui/react";
import axios from "axios";
import { FiSave, FiTruck } from "react-icons/fi";
import {
  MerchantBadge,
  MerchantPanel,
  MerchantSectionHeader,
} from "../../../components/common/merchantDashboardUI";

interface DeliveryConfigState {
  baseFee: number;
  freeDeliveryAbove: number;
  freeDeliveryEnabled: boolean;
  freeRadiusKm: number;
  perKmFee: number;
  maxFreeDistanceKm: number;
}

export default function DeliveryConfigPanel() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<DeliveryConfigState>({
    baseFee: 50,
    freeDeliveryAbove: 500,
    freeDeliveryEnabled: true,
    freeRadiusKm: 5,
    perKmFee: 8,
    maxFreeDistanceKm: 15,
  });

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get("/order/admin/delivery-config");
      const data = res?.data?.data;
      if (data) {
        setConfig({
          baseFee: Number(data.baseFee ?? 50),
          freeDeliveryAbove: Number(data.freeDeliveryAbove ?? 500),
          freeDeliveryEnabled: Boolean(data.freeDeliveryEnabled ?? true),
          freeRadiusKm: Number(data.freeRadiusKm ?? 5),
          perKmFee: Number(data.perKmFee ?? 8),
          maxFreeDistanceKm: Number(data.maxFreeDistanceKm ?? 15),
        });
      }
    } catch {
      // keep defaults
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await axios.put("/order/admin/delivery-config", config);
      if (res?.data?.data) {
        setConfig(res.data.data);
      }
      toast({
        title: "Delivery rules updated",
        description: "New distance & free-delivery rules are now live across checkout and cart.",
        status: "success",
        duration: 3000,
        isClosable: true,
      });
    } catch (err: any) {
      toast({
        title: "Failed to save delivery rules",
        description: err?.response?.data?.message || "Please try again.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <MerchantPanel>
      <MerchantSectionHeader
        title="Platform Delivery Pricing Rules"
        subtitle="Distance-aware delivery fee & free-delivery eligibility controlled by Business Sahayata."
        right={
          <MerchantBadge tone="info">
            <HStack spacing={1}>
              <Icon as={FiTruck} boxSize={3} />
              <Text>SuperAdmin Only</Text>
            </HStack>
          </MerchantBadge>
        }
        mb={4}
      />
      <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4} mb={4}>
        <FormControl>
          <FormLabel fontSize="xs" fontWeight="700">Base Delivery Fee (₹)</FormLabel>
          <NumberInput
            min={0}
            max={5000}
            value={config.baseFee}
            isDisabled={loading}
            onChange={(_, val) =>
              setConfig((p) => ({ ...p, baseFee: Number.isFinite(val) ? val : 0 }))
            }
          >
            <NumberInputField />
            <NumberInputStepper>
              <NumberIncrementStepper />
              <NumberDecrementStepper />
            </NumberInputStepper>
          </NumberInput>
          <FormHelperText fontSize="11px">Charged within free radius</FormHelperText>
        </FormControl>

        <FormControl>
          <FormLabel fontSize="xs" fontWeight="700">Free Radius (km)</FormLabel>
          <NumberInput
            min={0}
            max={100}
            value={config.freeRadiusKm}
            isDisabled={loading}
            onChange={(_, val) =>
              setConfig((p) => ({ ...p, freeRadiusKm: Number.isFinite(val) ? val : 0 }))
            }
          >
            <NumberInputField />
            <NumberInputStepper>
              <NumberIncrementStepper />
              <NumberDecrementStepper />
            </NumberInputStepper>
          </NumberInput>
          <FormHelperText fontSize="11px">Base fee covers up to this km</FormHelperText>
        </FormControl>

        <FormControl>
          <FormLabel fontSize="xs" fontWeight="700">Extra Per-Km Fee (₹/km)</FormLabel>
          <NumberInput
            min={0}
            max={500}
            value={config.perKmFee}
            isDisabled={loading}
            onChange={(_, val) =>
              setConfig((p) => ({ ...p, perKmFee: Number.isFinite(val) ? val : 0 }))
            }
          >
            <NumberInputField />
            <NumberInputStepper>
              <NumberIncrementStepper />
              <NumberDecrementStepper />
            </NumberInputStepper>
          </NumberInput>
          <FormHelperText fontSize="11px">Added beyond free radius</FormHelperText>
        </FormControl>

        <FormControl>
          <FormLabel fontSize="xs" fontWeight="700">Free Delivery Above (₹)</FormLabel>
          <NumberInput
            min={0}
            max={100000}
            value={config.freeDeliveryAbove}
            isDisabled={loading}
            onChange={(_, val) =>
              setConfig((p) => ({ ...p, freeDeliveryAbove: Number.isFinite(val) ? val : 0 }))
            }
          >
            <NumberInputField />
            <NumberInputStepper>
              <NumberIncrementStepper />
              <NumberDecrementStepper />
            </NumberInputStepper>
          </NumberInput>
          <FormHelperText fontSize="11px">Subtotal threshold for free shipping</FormHelperText>
        </FormControl>

        <FormControl>
          <FormLabel fontSize="xs" fontWeight="700">Max Free-Delivery Distance (km)</FormLabel>
          <NumberInput
            min={0}
            max={500}
            value={config.maxFreeDistanceKm}
            isDisabled={loading}
            onChange={(_, val) =>
              setConfig((p) => ({ ...p, maxFreeDistanceKm: Number.isFinite(val) ? val : 0 }))
            }
          >
            <NumberInputField />
            <NumberInputStepper>
              <NumberIncrementStepper />
              <NumberDecrementStepper />
            </NumberInputStepper>
          </NumberInput>
          <FormHelperText fontSize="11px">Longer orders stay chargeable</FormHelperText>
        </FormControl>

        <FormControl display="flex" flexDirection="column" justifyContent="center">
          <HStack justify="space-between" pt={2}>
            <Box>
              <FormLabel fontSize="xs" fontWeight="700" mb={0}>Enable Free Delivery</FormLabel>
              <Text fontSize="11px" color="gray.500">Allow free shipping above threshold</Text>
            </Box>
            <Switch
              colorScheme="purple"
              isChecked={config.freeDeliveryEnabled}
              isDisabled={loading}
              onChange={(e) =>
                setConfig((p) => ({ ...p, freeDeliveryEnabled: e.target.checked }))
              }
            />
          </HStack>
        </FormControl>
      </SimpleGrid>

      <Flex justify="flex-end">
        <Button
          size="sm"
          colorScheme="purple"
          leftIcon={<Icon as={FiSave} />}
          isLoading={saving}
          onClick={handleSave}
        >
          Save Delivery Rules
        </Button>
      </Flex>
    </MerchantPanel>
  );
}
