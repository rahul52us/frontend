import React from "react";
import useRegisterOverlay from "../../../hooks/useRegisterOverlay";
import {
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalFooter,
    ModalBody,
    ModalCloseButton,
    Button,
    Text,
    ButtonProps,
    Flex,
    Box,
    Image,
    HStack,
    useColorModeValue,
} from "@chakra-ui/react";
import { FiAlertTriangle } from "react-icons/fi";

interface ConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title?: string;
    message: React.ReactNode;
    confirmText?: string;
    cancelText?: string;
    confirmButtonProps?: ButtonProps;
    isLoading?: boolean;
    image?: string;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    title = "Confirm Action",
    message,
    confirmText = "Confirm",
    cancelText = "Cancel",
    confirmButtonProps,
    isLoading = false,
    image,
}) => {
    // Register confirmation modal for native back button dismissal
    useRegisterOverlay(isOpen, onClose, 'confirmation_modal', 10);

    const surfaceBg = useColorModeValue("var(--merchant-surface, #FFFFFF)", "#0f172a");
    const surfaceAltBg = useColorModeValue("var(--merchant-surface-alt, #F1F5F9)", "#1e293b");
    const textColor = useColorModeValue("var(--merchant-text, #0B1120)", "#f8fafc");
    const mutedColor = useColorModeValue("var(--merchant-text-muted, #64748B)", "#cbd5e1");
    const borderColor = useColorModeValue("var(--merchant-border, #E2E8F0)", "rgba(148, 163, 184, 0.24)");
    const dangerBg = useColorModeValue("red.50", "rgba(239, 68, 68, 0.16)");
    const dangerBorder = useColorModeValue("red.100", "rgba(239, 68, 68, 0.35)");
    const dangerColor = useColorModeValue("red.500", "red.300");

    return (
        <Modal isOpen={isOpen} onClose={onClose} isCentered size={{ base: "md", sm: "md" }}>
            <ModalOverlay bg="blackAlpha.600" backdropFilter="blur(4px)" />
            <ModalContent
                borderTopRadius="24px"
                borderBottomRadius={{ base: "0px", sm: "24px" }}
                alignSelf={{ base: "flex-end", sm: "center" }}
                m={{ base: 0, sm: "auto" }}
                w={{ base: "100%", sm: "auto" }}
                maxW={{ base: "100%", sm: "440px" }}
                minH={{ base: "48dvh", sm: "auto" }}
                maxH={{ base: "55dvh", sm: "90dvh" }}
                display="flex"
                flexDirection="column"
                justifyContent="space-between"
                overflow="hidden"
                bg={surfaceBg}
                color={textColor}
                borderWidth="1px"
                borderColor={borderColor}
                boxShadow={{
                    base: "0 -10px 40px rgba(0, 0, 0, 0.25)",
                    sm: "0 24px 48px rgba(0, 0, 0, 0.18)",
                }}
            >
                {/* Mobile Drag Handle */}
                <Box
                    display={{ base: "block", sm: "none" }}
                    w="36px"
                    h="4px"
                    borderRadius="full"
                    bg={borderColor}
                    mx="auto"
                    mt={2.5}
                    mb={1}
                />

                <ModalHeader
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                    pb={2.5}
                    pt={{ base: 2, sm: 4 }}
                    px={5}
                    borderBottomWidth="1px"
                    borderBottomColor={borderColor}
                >
                    <HStack spacing={2.5} align="center">
                        <Box
                            w="4px"
                            h="20px"
                            borderRadius="full"
                            bg="var(--color-error, #EF4444)"
                            flexShrink={0}
                        />
                        <Text fontSize="16px" fontWeight="800" color={textColor}>
                            {title}
                        </Text>
                    </HStack>
                    <ModalCloseButton
                        position="static"
                        size="sm"
                        borderRadius="10px"
                        w="32px"
                        h="32px"
                        bg={surfaceAltBg}
                        border="1px solid"
                        borderColor={borderColor}
                        color={mutedColor}
                        _hover={{
                            bg: "red.500",
                            color: "white",
                            borderColor: "red.500",
                        }}
                    />
                </ModalHeader>

                <ModalBody px={5} py={4}>
                    <Flex align="flex-start" gap={3.5}>
                        {image ? (
                            <Box boxSize="60px" flexShrink={0} borderRadius="12px" overflow="hidden">
                                <Image src={image} alt="Item" w="100%" h="100%" objectFit="cover" />
                            </Box>
                        ) : (
                            <Box
                                boxSize="40px"
                                flexShrink={0}
                                borderRadius="12px"
                                bg={dangerBg}
                                color={dangerColor}
                                border="1px solid"
                                borderColor={dangerBorder}
                                display="flex"
                                alignItems="center"
                                justifyContent="center"
                            >
                                <FiAlertTriangle size={20} />
                            </Box>
                        )}
                        <Box fontSize="sm" color={mutedColor} lineHeight="1.5">
                            {typeof message === "string" ? <Text>{message}</Text> : message}
                        </Box>
                    </Flex>
                </ModalBody>

                <ModalFooter
                    gap={2.5}
                    flexDirection={{ base: "column-reverse", sm: "row" }}
                    alignItems="stretch"
                    px={5}
                    pt={2.5}
                    pb={{ base: "calc(16px + env(safe-area-inset-bottom, 0px))", sm: 4 }}
                    borderTopWidth="1px"
                    borderTopColor={borderColor}
                    bg={surfaceBg}
                >
                    <Button
                        variant="outline"
                        w={{ base: "full", sm: "auto" }}
                        flex={{ sm: 1 }}
                        h="42px"
                        borderRadius="xl"
                        fontSize="13px"
                        fontWeight="700"
                        borderColor={borderColor}
                        color={textColor}
                        _hover={{ bg: surfaceAltBg }}
                        onClick={onClose}
                        isDisabled={isLoading}
                    >
                        {cancelText}
                    </Button>
                    <Button
                        bg="var(--color-error, #EF4444)"
                        color="white"
                        w={{ base: "full", sm: "auto" }}
                        flex={{ sm: 1 }}
                        h="42px"
                        borderRadius="xl"
                        fontSize="13px"
                        fontWeight="700"
                        boxShadow="0 4px 14px rgba(239, 68, 68, 0.3)"
                        _hover={{ bg: "red.600" }}
                        _active={{ transform: "scale(0.98)" }}
                        onClick={onConfirm}
                        isLoading={isLoading}
                        {...confirmButtonProps}
                    >
                        {confirmText}
                    </Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
};

export default ConfirmationModal;
