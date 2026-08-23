"use client";

import { FileText, Plus, X } from "lucide-react";
import NextImage from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";

import { Button, Textarea } from "@/components/ui";
import { cn } from "@/lib/utils";

const acceptedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const maxFileSize = 25 * 1024 * 1024;

export interface UploadNewVersionModalProps {
  assetName?: string;
  className?: string;
  currentVersion?: number;
  onClose?: () => void;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadNewVersionModal({
  assetName = "Campaign Hero",
  className,
  currentVersion = 2,
  onClose,
}: UploadNewVersionModalProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageDimensions, setImageDimensions] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const nextVersion = currentVersion + 1;

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, [isOpen]);

  function clearFile() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    setFile(null);
    setPreviewUrl(null);
    setImageDimensions(null);
    setFileError(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function closeModal() {
    clearFile();
    setIsOpen(false);
    onClose?.();
  }

  function selectFile(nextFile: File | undefined) {
    setIsDragActive(false);

    if (!nextFile) {
      return;
    }

    if (!acceptedMimeTypes.has(nextFile.type)) {
      clearFile();
      setFileError("Choose a JPEG, PNG, WebP, or AVIF image.");
      return;
    }

    if (nextFile.size > maxFileSize) {
      clearFile();
      setFileError("Choose an image smaller than 25 MB.");
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    const nextPreviewUrl = URL.createObjectURL(nextFile);
    previewUrlRef.current = nextPreviewUrl;
    setFile(nextFile);
    setFileError(null);
    setImageDimensions(null);
    setPreviewUrl(nextPreviewUrl);

    const image = new Image();
    image.onload = () => {
      if (previewUrlRef.current === nextPreviewUrl) {
        setImageDimensions(`${image.naturalWidth} × ${image.naturalHeight} px`);
      }
    };
    image.src = nextPreviewUrl;
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    selectFile(event.target.files?.[0]);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    selectFile(event.dataTransfer.files[0]);
  }

  function handleDialogKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
      return;
    }

    if (event.key !== "Tab") {
      return;
    }

    const focusableElements = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]):not([type="file"]), textarea:not([disabled]), [role="button"]',
    );

    if (!focusableElements || focusableElements.length === 0) {
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  }

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background-canvas/80 p-6">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-new-version-title"
        aria-describedby="upload-new-version-description"
        className={cn(
          "w-full max-w-[674px] overflow-hidden rounded-md border border-border-default bg-surface-1",
          className,
        )}
        onKeyDown={handleDialogKeyDown}
      >
        <header className="flex items-start justify-between gap-6 px-6 py-6">
          <h2 id="upload-new-version-title" className="type-heading-3 text-text-primary">
            Upload New Version
          </h2>

          <button
            type="button"
            aria-label="Close upload new version dialog"
            className="-mr-1 -mt-1 flex size-8 shrink-0 items-center justify-center rounded-xs text-text-secondary transition-colors duration-[var(--duration-normal)] ease-[var(--ease-standard)] hover:bg-surface-1-hover hover:text-text-primary"
            onClick={closeModal}
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>

        <div className="border-y border-border-subtle px-6 py-6">
          <div className="flex items-center gap-3 border border-border-default bg-background-canvas px-4 py-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xs border border-border-default text-text-secondary">
              <FileText aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm leading-5 font-semibold text-text-primary">{assetName}</p>
              <p className="type-metadata mt-1 flex items-center gap-2 text-text-tertiary">
                <span>Current version:</span>
                <span className="rounded-xs bg-surface-2 px-1.5 py-0.5 text-text-secondary">
                  v{currentVersion}
                </span>
                <span aria-hidden="true">→</span>
                <span className="rounded-xs bg-accent-subtle px-1.5 py-0.5 text-accent-text">
                  v{nextVersion}
                </span>
              </p>
            </div>
          </div>

          <p id="upload-new-version-description" className="type-body-large mt-6 text-text-secondary">
            Upload a replacement file for this asset. Version v{nextVersion} will be created automatically.
          </p>
        </div>

        <div className="space-y-5 px-6 py-6">
          {file && previewUrl ? (
            <div className="overflow-hidden rounded-sm border border-border-default bg-background-canvas">
              <div className="relative flex h-[170px] items-center justify-center border-b border-border-subtle px-6 py-4">
                <NextImage
                  src={previewUrl}
                  alt={`Preview of ${file.name}`}
                  width={480}
                  height={170}
                  unoptimized
                  className="h-full max-w-full object-contain"
                />
                <button
                  type="button"
                  aria-label="Remove selected version file"
                  className="absolute right-4 top-4 flex size-8 items-center justify-center rounded-xs border border-border-default bg-surface-1 text-text-secondary transition-colors duration-[var(--duration-normal)] ease-[var(--ease-standard)] hover:bg-surface-1-hover hover:text-text-primary"
                  onClick={clearFile}
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 px-4 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xs border border-border-default text-text-secondary">
                    <FileText aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm leading-5 font-semibold text-text-primary">
                      {file.name}
                    </p>
                    <p className="type-metadata mt-0.5 truncate text-text-tertiary">
                      {formatFileSize(file.size)}
                      {imageDimensions ? ` · ${imageDimensions}` : ""}
                      {` · ${file.type.replace("image/", "").toUpperCase()}`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  className="inline-flex h-9 shrink-0 items-center justify-center rounded-sm border border-border-default px-3 text-[13px] leading-4 font-semibold text-text-primary transition-colors duration-[var(--duration-normal)] ease-[var(--ease-standard)] hover:bg-surface-1-hover"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Replace
                </button>
              </div>
            </div>
          ) : (
            <div
              data-autofocus
              role="button"
              tabIndex={0}
              aria-label="Choose a replacement asset file"
              aria-describedby="version-file-requirements"
              className={cn(
                "flex h-[108px] cursor-pointer items-center gap-4 rounded-sm border border-dashed border-border-default bg-background-canvas px-8 outline-none",
                "transition-[background-color,border-color] duration-[var(--duration-normal)] ease-[var(--ease-standard)]",
                "hover:border-border-strong hover:bg-surface-1-hover focus-visible:border-border-focus focus-visible:outline-border-focus",
                isDragActive && "border-border-focus bg-accent-subtle",
                fileError && "border-status-danger",
              )}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragEnter={(event) => {
                event.preventDefault();
                setIsDragActive(true);
              }}
              onDragLeave={() => setIsDragActive(false)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xs border border-border-default text-text-secondary">
                <Plus aria-hidden="true" className="size-4" />
              </span>
              <div>
                <p className="type-body-large text-text-secondary">Drag file here or click to browse</p>
                <p id="version-file-requirements" className="type-metadata mt-1 text-text-disabled">
                  JPEG · PNG · WebP · AVIF · max 25 MB
                </p>
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            tabIndex={-1}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            onChange={handleFileChange}
          />

          {fileError ? (
            <p role="alert" className="-mt-2 text-xs leading-4 text-status-danger">
              {fileError}
            </p>
          ) : null}

          <Textarea
            label="Version note"
            optional
            placeholder="Briefly describe what changed in this version"
            className="min-h-[90px] resize-none"
          />
        </div>

        <footer className="flex justify-end gap-2 border-t border-border-subtle px-6 py-6">
          <button
            type="button"
            className="inline-flex h-9 items-center justify-center rounded-sm border border-border-default px-3 text-[13px] leading-4 font-semibold text-text-primary transition-colors duration-[var(--duration-normal)] ease-[var(--ease-standard)] hover:bg-surface-1-hover"
            onClick={closeModal}
          >
            Cancel
          </button>
          <Button className="h-9" disabled>
            Upload v{nextVersion}
          </Button>
        </footer>
      </div>
    </div>
  );
}
