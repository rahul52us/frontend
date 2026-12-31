"use client";

import { Button, FormControl, FormLabel, Text, Textarea, VStack } from "@chakra-ui/react";
import { ReactNode, useEffect, useState } from "react";
import CustomDrawer from "../common/Drawer/CustomDrawer";
import { PhotoPicker } from "./ServiceUi";

/** One question with a written answer, and photos when asked. Used for cancel, problem and guarantee. */
const AskDrawer = ({ isOpen, onClose, title, note, label, button, minLength = 3, maxPhotos = 0, isDanger, isSaving, onSubmit, children, isReady = true }: {
  isOpen: boolean; onClose: () => void; title: string; note?: ReactNode; label: string; button: string; minLength?: number; maxPhotos?: number;
  isDanger?: boolean; isSaving?: boolean; onSubmit: (text: string, photos: string[]) => void; children?: ReactNode; isReady?: boolean;
}) => {
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  useEffect(() => {
    if (!isOpen) return;
    setText("");
    setPhotos([]);
  }, [isOpen]);

  return (
    <CustomDrawer
      open={isOpen} close={onClose} title={title} width={{ base: "100%", md: "480px" }}
      footer={<Button w="full" colorScheme={isDanger ? "red" : "brand"} isLoading={isSaving} isDisabled={text.trim().length < minLength || !isReady} onClick={() => onSubmit(text.trim(), photos)}>{button}</Button>}
    >
      <VStack align="stretch" spacing={4} p={{ base: 1, md: 2 }}>
        {note ? <Text fontSize="sm" color="var(--color-text-muted)">{note}</Text> : null}
        {children}
        <FormControl isRequired={minLength > 0}>
          <FormLabel fontSize="sm">{label}</FormLabel>
          <Textarea value={text} maxLength={300} rows={3} onChange={(event) => setText(event.target.value)} />
        </FormControl>
        {maxPhotos ? <PhotoPicker photos={photos} onChange={setPhotos} max={maxPhotos} /> : null}
      </VStack>
    </CustomDrawer>
  );
};

export default AskDrawer;
