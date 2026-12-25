import React, { useRef, useState } from "react";
import { ImagePlus, Trash2, User } from "lucide-react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Card } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { str } from "@/lib/utils";
import { ACCEPTED_PHOTO_TYPES, type StoredPhoto } from "@/features/resumes/storage/photoStorage";
import type { RenderCVFormModel } from "@/features/editor/utils/yamlAdapter";
import { MultiValueField, TextField } from "./ContactFields";

interface PersonalInfoSectionProps {
  cv: RenderCVFormModel["cv"];
  photo?: StoredPhoto | null;
  photoPreviewUrl?: string | null;
  onUploadPhoto?: (file: File) => void;
  onRemovePhoto?: () => void;
  onUpdateCv: (fields: Partial<RenderCVFormModel["cv"]>) => void;
}

export const PersonalInfoSection: React.FC<PersonalInfoSectionProps> = ({
  cv,
  photo,
  photoPreviewUrl,
  onUploadPhoto,
  onRemovePhoto,
  onUpdateCv,
}) => {
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [isPhotoDragOver, setIsPhotoDragOver] = useState(false);

  return (
    <Card size="sm" className="gap-0 py-0 ring-border">
      <AccordionItem value="personal" className="not-last:border-b-0">
        <AccordionTrigger className="px-4 py-3 text-sm font-semibold hover:no-underline">
          <span className="flex items-center gap-2">
            <User className="size-4 text-muted-foreground" />
            Personal Information
          </span>
        </AccordionTrigger>
        <AccordionContent className="px-4 pt-0 pb-4">
          <Separator className="mb-4" />
          <div className="flex flex-col gap-3">
            <TextField
              id="cv-name"
              label="Name"
              value={cv.name || ""}
              onChange={(v) => onUpdateCv({ name: v })}
              placeholder="e.g. Meinard Francisco"
            />
            <TextField
              id="cv-headline"
              label="Headline"
              value={cv.headline || ""}
              onChange={(v) => onUpdateCv({ headline: v })}
              placeholder="e.g. Software Engineer"
            />
            <TextField
              id="cv-location"
              label="Location"
              value={cv.location || ""}
              onChange={(v) => onUpdateCv({ location: v })}
              placeholder="e.g. Antipolo, Philippines"
            />
            <MultiValueField
              idPrefix="cv-email"
              label="Email"
              singularLabel="email"
              type="email"
              value={cv.email}
              onChange={(v) => onUpdateCv({ email: v })}
              placeholder="email@example.com"
            />
            <MultiValueField
              idPrefix="cv-phone"
              label="Phone"
              singularLabel="phone"
              type="tel"
              value={cv.phone}
              onChange={(v) => onUpdateCv({ phone: v })}
              placeholder="+1 555 123 4567"
            />
            <MultiValueField
              idPrefix="cv-website"
              label="Website"
              singularLabel="website"
              type="url"
              value={cv.website}
              onChange={(v) => onUpdateCv({ website: v })}
              placeholder="https://..."
            />
            <Field
              className={`rounded-lg transition-shadow ${
                isPhotoDragOver ? "bg-primary/5 ring-2 ring-primary/60 ring-offset-2" : ""
              }`}
              onDragOver={(e) => {
                if (!onUploadPhoto || !e.dataTransfer.types.includes("Files")) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "copy";
                if (!isPhotoDragOver) setIsPhotoDragOver(true);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setIsPhotoDragOver(false);
                }
              }}
              onDrop={(e) => {
                if (!onUploadPhoto) return;
                e.preventDefault();
                setIsPhotoDragOver(false);
                const file = e.dataTransfer.files?.[0];
                if (file) {
                  onUploadPhoto(file);
                }
              }}
            >
              <FieldLabel htmlFor="cv-photo">Photo</FieldLabel>
              <input
                ref={photoInputRef}
                type="file"
                accept={ACCEPTED_PHOTO_TYPES.join(",")}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onUploadPhoto?.(file);
                  }
                  e.target.value = "";
                }}
              />
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                {photoPreviewUrl && (
                  <img
                    src={photoPreviewUrl}
                    alt="CV portrait preview"
                    className="size-10 shrink-0 rounded-md border border-border object-cover"
                  />
                )}
                <ButtonGroup className="w-full">
                  <Input
                    id="cv-photo"
                    type="text"
                    className="h-9 flex-1"
                    value={str(cv.photo)}
                    onChange={(e) => onUpdateCv({ photo: e.target.value || undefined })}
                    placeholder="Upload image or paste https://... URL"
                  />
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          type="button"
                          variant="outline"
                          className="h-9 shrink-0 gap-1.5 px-3 text-xs"
                          onClick={() => photoInputRef.current?.click()}
                          aria-label="Upload photo"
                        >
                          <ImagePlus className="size-3.5" />
                          Upload
                        </Button>
                      }
                    />
                    <TooltipContent>Upload PNG, JPEG, or WebP (max 5 MB)</TooltipContent>
                  </Tooltip>
                  {(photo || cv.photo) && (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            className="size-9 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => {
                              if (onRemovePhoto) {
                                onRemovePhoto();
                              } else {
                                onUpdateCv({ photo: undefined });
                              }
                            }}
                            aria-label="Remove photo"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        }
                      />
                      <TooltipContent>Remove photo</TooltipContent>
                    </Tooltip>
                  )}
                </ButtonGroup>
              </div>
              <FieldDescription className="text-xs">
                {photo
                  ? `Stored locally in browser (${photo.filename}). Mounted into Typst WASM during render.`
                  : "Upload PNG/JPEG/WebP (max 5 MB) stored locally, or paste an HTTP(S) image URL."}
              </FieldDescription>
            </Field>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Card>
  );
};
