"use client";

import {
  Button,
  FormControl,
  FormHelperText,
  FormLabel,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Text,
  Textarea,
  useToast,
} from "@chakra-ui/react";
import axios from "axios";
import React, { useEffect, useState } from "react";

interface BlockUserModalProps {
  user: any | null;
  onClose: () => void;
  onDone: () => void;
}

export const BlockUserModal: React.FC<BlockUserModalProps> = ({ user, onClose, onDone }) => {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const isBlocked = Boolean(user?.blockedByAdmin);
  const displayName = user?.name || user?.phone || "this user";

  useEffect(() => {
    setReason("");
  }, [user?._id]);

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const { data } = await axios.patch(`/user/admin/${user._id}/block`, {
        blocked: !isBlocked,
        ...(isBlocked ? {} : { reason: reason.trim() }),
      });
      toast({ title: data?.message || "Saved", status: "success", duration: 2500 });
      onDone();
      onClose();
    } catch (err: any) {
      toast({
        title: isBlocked ? "Could not unblock user" : "Could not block user",
        description: err?.response?.data?.message || err?.message,
        status: "error",
        duration: 3500,
        isClosable: true,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={Boolean(user)} onClose={onClose} isCentered size={{ base: "xs", sm: "md" }}>
      <ModalOverlay />
      <ModalContent borderRadius="16px">
        <ModalHeader fontSize="md">{isBlocked ? "Unblock" : "Block"} {displayName}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          {isBlocked ? (
            <Text fontSize="sm">
              {displayName} will be able to sign in and order again.
              {user?.blockedReason ? ` Blocked for: ${user.blockedReason}` : ""}
            </Text>
          ) : (
            <>
              <Text fontSize="sm" mb={3}>
                {displayName} will be signed out and cannot sign in until you unblock them.
              </Text>
              <FormControl isRequired>
                <FormLabel fontSize="sm">Reason</FormLabel>
                <Textarea
                  size="sm"
                  maxLength={300}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Repeated fake orders"
                />
                <FormHelperText fontSize="xs">Kept in the audit log.</FormHelperText>
              </FormControl>
            </>
          )}
        </ModalBody>
        <ModalFooter gap={2}>
          <Button size="sm" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            colorScheme={isBlocked ? "green" : "red"}
            isLoading={saving}
            isDisabled={!isBlocked && reason.trim().length < 3}
            onClick={handleSubmit}
          >
            {isBlocked ? "Unblock" : "Block"}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};
