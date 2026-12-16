"use client";

import { FileImage, Plus, X } from "lucide-react";
import NextImage from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";

import { Button, Input, Textarea } from "@/components/ui";
import { validateAssetFile } from "@/features/assets/lib/file-validation";
import { cn } from "@/lib/utils";

export interface AddAssetModalProps {
  className?: string;
  projectId: string;
  onClose?: () => void;
  onUploaded?: () => void;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AddAssetModal({
  className,
  projectId,
  onClose,
  onUploaded,
}: AddAssetModalProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageDimensions, setImageDimensions] = useState<string | null>(null);
  const [assetName, setAssetName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  function closeModal() {
    if (isUploading) return;
    clearFile();
    setIsOpen(false);
    onClose?.();
  }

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

  function selectFile(nextFile: File | undefined) {
    setIsDragActive(false);

    if (!nextFile) {
      return;
    }

    const validationIssue = validateAssetFile(nextFile);
    if (validationIssue === "unsupported_type") {
      clearFile();
      setFileError("Choose a JPEG, PNG, WebP, or AVIF image.");
      return;
    }

    if (validationIssue === "too_large") {
      clearFile();
      setFileError("Choose an image up to 25 MB.");
      return;
    }
    if (validationIssue) {
      clearFile();
      setFileError("Choose a non-empty image file.");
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

  function uploadAsset() {
    if (!file || !assetName.trim() || isUploading) return;
    setUploadError(null);
    setIsUploading(true);
    setUploadProgress(0);
    const body = new FormData();
    body.set("file", file);
    body.set("name", assetName);
    body.set("category", category);
    body.set("description", description);

    const request = new XMLHttpRequest();
    request.open("POST", `/api/projects/${projectId}/assets`);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) setUploadProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      setIsUploading(false);
      if (request.status >= 200 && request.status < 300) {
        onUploaded?.();
        clearFile();
        setIsOpen(false);
        onClose?.();
        return;
      }
      try {
        const response = JSON.parse(request.responseText) as { error?: string };
        setUploadError(response.error ?? "No se pudo subir el Asset. Intentá nuevamente.");
      } catch {
        setUploadError("No se pudo subir el Asset. Intentá nuevamente.");
      }
    };
    request.onerror = () => {
      setIsUploading(false);
      setUploadError("Se perdió la conexión durante la subida. Revisá tu conexión e intentá nuevamente.");
    };
    request.send(body);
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
    <div className="fixed inset-0 z-50 grid place-items-center bg-background-canvas/80 p-4 sm:p-6">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-asset-title"
        aria-describedby="add-asset-description"
        className={cn(
          "flex max-h-[calc(100dvh-2rem)] w-full max-w-[674px] flex-col overflow-hidden rounded-md bg-surface-1 shadow-[var(--shadow-dialog)]",
          className,
        )}
        onKeyDown={handleDialogKeyDown}
      >
        <header className="flex shrink-0 items-start justify-between gap-6 border-b border-border-subtle px-6 py-6">
          <div>
            <h2 id="add-asset-title" className="type-heading-3 text-text-primary">
              Add Asset
            </h2>
            <p id="add-asset-description" className="type-body-large mt-1 text-text-secondary">
              Upload a visual asset. Version v1 will be created automatically.
            </p>
          </div>

          <button
            type="button"
            aria-label="Close add asset dialog"
            className="-mr-1 -mt-1 flex size-8 shrink-0 items-center justify-center rounded-xs text-text-secondary transition-colors duration-[var(--duration-normal)] ease-[var(--ease-standard)] hover:bg-surface-1-hover hover:text-text-primary"
            onClick={closeModal}
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-6">
          {file && previewUrl ? (
            <div className="overflow-hidden rounded-sm bg-background-canvas">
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
                  aria-label="Remove selected file"
                  className="absolute right-4 top-4 flex size-8 items-center justify-center rounded-xs bg-surface-1 text-text-secondary transition-colors duration-[var(--duration-normal)] ease-[var(--ease-standard)] hover:bg-surface-1-hover hover:text-text-primary"
                  onClick={clearFile}
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 px-4 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xs bg-surface-2 text-text-secondary">
                    <FileImage aria-hidden="true" className="size-5" />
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
                  className="inline-flex h-9 shrink-0 items-center justify-center rounded-sm px-3 text-[13px] leading-4 font-semibold text-text-primary transition-colors duration-[var(--duration-normal)] ease-[var(--ease-standard)] hover:bg-surface-1-hover"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Replace
                </button>
              </div>
            </div>
          ) : (
            <div
              role="button"
              tabIndex={0}
              aria-label="Choose an asset file"
              aria-describedby="asset-file-requirements"
              className={cn(
                "flex h-[150px] cursor-pointer flex-col items-center justify-center rounded-sm border border-dashed border-border-default bg-background-canvas px-6 text-center outline-none",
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
              <span className="mb-3 flex size-11 items-center justify-center rounded-xs bg-surface-2 text-text-secondary">
                <Plus aria-hidden="true" className="size-4" />
              </span>
              <p className="type-body-large text-text-secondary">Drag file here or click to browse</p>
              <p id="asset-file-requirements" className="type-metadata mt-2 text-text-disabled">
                JPEG · PNG · WebP · AVIF · max 25 MB
              </p>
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

          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              data-autofocus
              label="Asset Name"
              placeholder="Campaign hero"
              required
              inputSize="lg"
              maxLength={160}
              value={assetName}
              onChange={(event) => setAssetName(event.target.value)}
            />
            <Input
              label="Category"
              optional
              placeholder="e.g. Social · 9:16"
              inputSize="lg"
              maxLength={80}
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            />
          </div>

          <Textarea
            label="Description"
            optional
            placeholder="Short description"
            className="min-h-[90px] resize-none"
            maxLength={2000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          {uploadError ? <p role="alert" className="text-xs leading-4 text-status-danger">{uploadError}</p> : null}
          {isUploading ? (
            <div aria-live="polite" className="space-y-1.5">
              <div className="flex justify-between text-xs text-text-secondary"><span>Uploading asset…</span><span>{uploadProgress}%</span></div>
              <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={uploadProgress} aria-label="Asset upload progress" className="h-1 overflow-hidden bg-surface-3"><div className="h-full bg-accent-default transition-[width]" style={{ width: `${uploadProgress}%` }} /></div>
            </div>
          ) : null}
        </div>

        <footer className="flex shrink-0 justify-end gap-2 border-t border-border-subtle px-6 py-6">
          <button
            type="button"
            className="inline-flex h-9 items-center justify-center rounded-sm px-3 text-[13px] leading-4 font-semibold text-text-primary transition-colors duration-[var(--duration-normal)] ease-[var(--ease-standard)] hover:bg-surface-1-hover"
            disabled={isUploading}
            onClick={closeModal}
          >
            Cancel
          </button>
          <Button className="h-9" disabled={!file || !assetName.trim() || isUploading} onClick={uploadAsset}>
            {isUploading ? "Uploading…" : "Upload Asset"}
          </Button>
        </footer>
      </div>
    </div>
  );
}
