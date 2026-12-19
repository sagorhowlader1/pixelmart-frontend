"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import {
  PRODUCT_FILE_NAME_MAX_LENGTH,
  PRODUCT_FILE_TYPE_MAX_LENGTH,
  PRODUCT_FULL_DESCRIPTION_MAX_LENGTH,
  PRODUCT_IMAGE_ALLOWED_MIME_TYPES,
  PRODUCT_IMAGE_MAX_SIZE_BYTES,
  PRODUCT_IMAGE_MIME_TYPE_MAX_LENGTH,
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_PREVIEW_IMAGES_MAX_COUNT,
  PRODUCT_SHORT_DESCRIPTION_MAX_LENGTH,
  PRODUCT_TAG_MAX_LENGTH,
  PRODUCT_TAGS_MAX_COUNT,
  type CategoryView,
  type ProductImageMetadata,
  type ProductView,
} from "@pixelmart/shared";

import { ImageUploadStatus } from "@/components/seller/image-upload-status";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  addProductTag,
  buildProductCreatePayload,
  buildProductUpdatePayload,
  CREATE_UPLOAD_BLOCKED_MESSAGE,
  EDIT_UPLOAD_BLOCKED_MESSAGE,
  emptyProductFormState,
  isDevelopmentPlaceholderMode,
  productToFormState,
  removeProductTag,
  type ProductFormState,
} from "@/lib/product-form";
import { createProduct, friendlyProductError, updateProduct } from "@/lib/products-api";
import { friendlyImageUploadError, uploadProductImage } from "@/lib/uploads-api";

interface ProductFormProps {
  apiBaseUrl: string;
  mode: "create" | "edit";
  categories: CategoryView[];
  initialProduct?: ProductView | null;
  onSaved: (product: ProductView, message: string) => void;
  onNotify: (type: "success" | "error", message: string) => void;
}

const textareaClassName =
  "flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-destructive";

const selectClassName =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-destructive";

const MAX_IMAGE_SIZE_LABEL = `${Math.round(PRODUCT_IMAGE_MAX_SIZE_BYTES / (1024 * 1024))} MB`;

function fieldErrorId(field: string): string {
  return `product-${field}-error`;
}

export function ProductForm({
  apiBaseUrl,
  mode,
  categories,
  initialProduct = null,
  onSaved,
  onNotify,
}: ProductFormProps): React.JSX.Element {
  const allowDevelopmentPlaceholders = isDevelopmentPlaceholderMode();
  const submittingRef = useRef(false);
  const [form, setForm] = useState<ProductFormState>(() =>
    initialProduct ? productToFormState(initialProduct) : emptyProductFormState(),
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isThumbnailUploading, setIsThumbnailUploading] = useState(false);
  const [thumbnailUploadError, setThumbnailUploadError] = useState<string | null>(null);
  const [isPreviewUploading, setIsPreviewUploading] = useState(false);
  const [previewUploadError, setPreviewUploadError] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [tagError, setTagError] = useState<string | null>(null);
  const isUploading = isThumbnailUploading || isPreviewUploading;
  const imageAccept = PRODUCT_IMAGE_ALLOWED_MIME_TYPES.join(",");

  function clearFieldError(field: string): void {
    setFieldErrors((current) => {
      if (!(field in current)) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function updateField<K extends keyof ProductFormState>(
    field: K,
    value: ProductFormState[K],
  ): void {
    setForm((current) => ({ ...current, [field]: value }));
    clearFieldError(String(field));
    setFormError(null);
  }

  async function handleThumbnailFile(file: File): Promise<void> {
    setThumbnailUploadError(null);
    clearFieldError("thumbnail");
    setFormError(null);
    setIsThumbnailUploading(true);

    try {
      const image = await uploadProductImage(apiBaseUrl, file);
      setForm((current) => ({ ...current, thumbnail: image }));
    } catch (error) {
      const message = friendlyImageUploadError(error);
      setThumbnailUploadError(message);
      onNotify("error", message);
    } finally {
      setIsThumbnailUploading(false);
    }
  }

  async function handlePreviewFiles(files: File[]): Promise<void> {
    if (files.length === 0) {
      return;
    }

    const remaining = PRODUCT_PREVIEW_IMAGES_MAX_COUNT - form.previewImages.length;
    if (remaining <= 0) {
      setPreviewUploadError(
        `You can add up to ${PRODUCT_PREVIEW_IMAGES_MAX_COUNT} preview images. Remove one before adding another.`,
      );
      return;
    }

    if (files.length > remaining) {
      setPreviewUploadError(
        `You can add up to ${PRODUCT_PREVIEW_IMAGES_MAX_COUNT} preview images. Remove an existing preview or select fewer files.`,
      );
      return;
    }

    setPreviewUploadError(null);
    clearFieldError("previewImages");
    setFormError(null);
    setIsPreviewUploading(true);

    const uploaded: ProductImageMetadata[] = [];
    const errors: string[] = [];

    try {
      for (const file of files) {
        try {
          uploaded.push(await uploadProductImage(apiBaseUrl, file));
        } catch (error) {
          errors.push(`${file.name}: ${friendlyImageUploadError(error)}`);
        }
      }

      if (uploaded.length > 0) {
        setForm((current) => ({
          ...current,
          previewImages: [...current.previewImages, ...uploaded],
        }));
      }

      if (errors.length > 0) {
        const message = errors.join(" ");
        setPreviewUploadError(message);
        onNotify("error", message);
      }
    } finally {
      setIsPreviewUploading(false);
    }
  }

  async function handleReplacePreviewFile(index: number, file: File): Promise<void> {
    setPreviewUploadError(null);
    clearFieldError("previewImages");
    setFormError(null);
    setIsPreviewUploading(true);

    try {
      const image = await uploadProductImage(apiBaseUrl, file);
      setForm((current) => ({
        ...current,
        previewImages: current.previewImages.map((existing, imageIndex) =>
          imageIndex === index ? image : existing,
        ),
      }));
    } catch (error) {
      const message = friendlyImageUploadError(error);
      setPreviewUploadError(message);
      onNotify("error", message);
    } finally {
      setIsPreviewUploading(false);
    }
  }

  function removePreviewImage(index: number): void {
    setForm((current) => ({
      ...current,
      previewImages: current.previewImages.filter((_, imageIndex) => imageIndex !== index),
    }));
    clearFieldError("previewImages");
    setPreviewUploadError(null);
    setFormError(null);
  }

  function handleAddTag(): void {
    const result = addProductTag(form.tags, tagInput);
    if (result.error) {
      setTagError(result.error);
      return;
    }

    setForm((current) => ({ ...current, tags: result.tags }));
    setTagInput("");
    setTagError(null);
    clearFieldError("tags");
    setFormError(null);
  }

  function handleRemoveTag(tag: string): void {
    setForm((current) => ({ ...current, tags: removeProductTag(current.tags, tag) }));
    clearFieldError("tags");
    setFormError(null);
  }

  function reportPreparationFailure(preparation: {
    fieldErrors: Record<string, string>;
    generalError: string | null;
  }): void {
    setFieldErrors(preparation.fieldErrors);
    if (preparation.generalError) {
      setFormError(preparation.generalError);
    }

    if (Object.keys(preparation.fieldErrors).length > 0) {
      onNotify("error", "Check the highlighted fields.");
    } else if (preparation.generalError) {
      onNotify("error", preparation.generalError);
    }
  }

  async function saveProduct(
    request: () => Promise<{ product: ProductView }>,
    successMessage: string,
  ): Promise<void> {
    setFieldErrors({});
    submittingRef.current = true;
    setIsSaving(true);

    try {
      const result = await request();
      onSaved(result.product, successMessage);
    } catch (error) {
      const message = friendlyProductError(error);
      setFormError(message);
      onNotify("error", message);
    } finally {
      submittingRef.current = false;
      setIsSaving(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (submittingRef.current || isUploading) {
      return;
    }

    setFormError(null);

    if (mode === "create") {
      const preparation = buildProductCreatePayload(form, { allowDevelopmentPlaceholders });
      if (!preparation.ok) {
        reportPreparationFailure(preparation);
        return;
      }

      await saveProduct(
        () => createProduct(apiBaseUrl, preparation.payload),
        "Product created and submitted for review.",
      );
      return;
    }

    if (!initialProduct) {
      const message = "The product could not be loaded. Go back and try again.";
      setFormError(message);
      onNotify("error", message);
      return;
    }

    const preparation = buildProductUpdatePayload(form, initialProduct, {
      allowDevelopmentPlaceholders,
    });
    if (!preparation.ok) {
      reportPreparationFailure(preparation);
      return;
    }

    await saveProduct(
      () => updateProduct(apiBaseUrl, initialProduct.id, preparation.payload),
      "Product updated successfully.",
    );
  }

  const digitalFileNotice = allowDevelopmentPlaceholders
    ? "Development mode: placeholder storage metadata will be generated for the digital file fields so you can test the full product workflow. No digital file is uploaded or stored, and this behavior is disabled in production."
    : mode === "create"
      ? CREATE_UPLOAD_BLOCKED_MESSAGE
      : EDIT_UPLOAD_BLOCKED_MESSAGE;

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-6">
      <div
        role="note"
        className="rounded-md border border-sky-500/30 bg-sky-500/10 p-4 text-sm text-sky-900"
      >
        <p className="font-semibold">Product images are uploaded securely</p>
        <p className="mt-1">
          Upload a thumbnail and optional preview images as JPEG, PNG, or WebP files up to{" "}
          {MAX_IMAGE_SIZE_LABEL} each. Image previews appear below before you submit the product.
        </p>
      </div>

      <div
        role="note"
        className="rounded-md border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-900"
      >
        <p className="font-semibold">Digital file uploads are not connected yet</p>
        <p className="mt-1">{digitalFileNotice}</p>
      </div>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-xl">Basic information</CardTitle>
          <CardDescription>
            {mode === "create"
              ? "New products are submitted with server-controlled Pending Review status."
              : "Update the public listing details for this product."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 pt-6">
          <div className="space-y-2">
            <label htmlFor="productName" className="text-sm font-medium">
              Product Name
            </label>
            <Input
              id="productName"
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              maxLength={PRODUCT_NAME_MAX_LENGTH}
              placeholder="Pro Creator Bundle"
              autoComplete="off"
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? fieldErrorId("name") : undefined}
            />
            {fieldErrors.name ? (
              <p id={fieldErrorId("name")} role="alert" className="text-xs text-destructive">
                {fieldErrors.name}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label htmlFor="productCategoryId" className="text-sm font-medium">
              Category
            </label>
            <select
              id="productCategoryId"
              value={form.categoryId}
              onChange={(event) => updateField("categoryId", event.target.value)}
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.categoryId)}
              aria-describedby={fieldErrors.categoryId ? fieldErrorId("categoryId") : undefined}
              className={selectClassName}
            >
              <option value="">Choose a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {fieldErrors.categoryId ? (
              <p id={fieldErrorId("categoryId")} role="alert" className="text-xs text-destructive">
                {fieldErrors.categoryId}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label htmlFor="productShortDescription" className="text-sm font-medium">
              Short Description
            </label>
            <textarea
              id="productShortDescription"
              rows={3}
              value={form.shortDescription}
              onChange={(event) => updateField("shortDescription", event.target.value)}
              maxLength={PRODUCT_SHORT_DESCRIPTION_MAX_LENGTH}
              placeholder="A concise summary shown in product listings."
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.shortDescription)}
              aria-describedby={
                fieldErrors.shortDescription ? fieldErrorId("shortDescription") : undefined
              }
              className={textareaClassName}
            />
            {fieldErrors.shortDescription ? (
              <p
                id={fieldErrorId("shortDescription")}
                role="alert"
                className="text-xs text-destructive"
              >
                {fieldErrors.shortDescription}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label htmlFor="productFullDescription" className="text-sm font-medium">
              Full Description
            </label>
            <textarea
              id="productFullDescription"
              rows={7}
              value={form.fullDescription}
              onChange={(event) => updateField("fullDescription", event.target.value)}
              maxLength={PRODUCT_FULL_DESCRIPTION_MAX_LENGTH}
              placeholder="Describe what buyers receive, what is included, and how to use it."
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.fullDescription)}
              aria-describedby={
                fieldErrors.fullDescription ? fieldErrorId("fullDescription") : undefined
              }
              className={textareaClassName}
            />
            {fieldErrors.fullDescription ? (
              <p
                id={fieldErrorId("fullDescription")}
                role="alert"
                className="text-xs text-destructive"
              >
                {fieldErrors.fullDescription}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-xl">Images</CardTitle>
          <CardDescription>
            Upload a thumbnail and optional preview images. Supported formats: JPEG, PNG, and WebP,
            up to {MAX_IMAGE_SIZE_LABEL} per image.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          <div className="space-y-3">
            <div className="space-y-2">
              <label htmlFor="productThumbnailFile" className="text-sm font-medium">
                Thumbnail Image
              </label>
              <Input
                id="productThumbnailFile"
                type="file"
                accept={imageAccept}
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (file) {
                    void handleThumbnailFile(file);
                  }
                }}
                disabled={isSaving || isThumbnailUploading}
                aria-invalid={Boolean(fieldErrors.thumbnail || thumbnailUploadError)}
                aria-describedby="productThumbnailFile-hint"
              />
              <p id="productThumbnailFile-hint" className="text-xs text-muted-foreground">
                JPEG, PNG, or WebP, maximum {MAX_IMAGE_SIZE_LABEL}. The uploaded image is previewed
                below.
              </p>
            </div>
            <ImageUploadStatus
              isUploading={isThumbnailUploading}
              uploadingLabel="Uploading thumbnail..."
              error={thumbnailUploadError}
            />
            {form.thumbnail ? (
              <div className="overflow-hidden rounded-md border bg-muted/30 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- uploaded public image URLs can use arbitrary hosts. */}
                <img
                  src={form.thumbnail.url}
                  alt="Thumbnail preview"
                  className="h-40 w-full max-w-xs rounded object-contain"
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  Thumbnail ready
                  {form.thumbnail.width && form.thumbnail.height
                    ? ` (${form.thumbnail.width} × ${form.thumbnail.height})`
                    : ""}
                  . Select another file to replace it before submitting.
                </p>
              </div>
            ) : (
              <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                No thumbnail uploaded yet.
              </p>
            )}
            {fieldErrors.thumbnail ? (
              <p role="alert" className="text-xs text-destructive">
                {fieldErrors.thumbnail}
              </p>
            ) : null}
          </div>

          <div className="space-y-3">
            <div className="space-y-2">
              <label htmlFor="productPreviewImages" className="text-sm font-medium">
                Preview Images{" "}
                <span className="font-normal text-muted-foreground">
                  (optional, up to {PRODUCT_PREVIEW_IMAGES_MAX_COUNT})
                </span>
              </label>
              <Input
                id="productPreviewImages"
                type="file"
                multiple
                accept={imageAccept}
                onChange={(event) => {
                  const files = Array.from(event.currentTarget.files ?? []);
                  event.currentTarget.value = "";
                  void handlePreviewFiles(files);
                }}
                disabled={
                  isSaving ||
                  isPreviewUploading ||
                  form.previewImages.length >= PRODUCT_PREVIEW_IMAGES_MAX_COUNT
                }
                aria-invalid={Boolean(fieldErrors.previewImages || previewUploadError)}
                aria-describedby="productPreviewImages-hint"
              />
              <p id="productPreviewImages-hint" className="text-xs text-muted-foreground">
                {form.previewImages.length} of {PRODUCT_PREVIEW_IMAGES_MAX_COUNT} preview images
                added. JPEG, PNG, or WebP, maximum {MAX_IMAGE_SIZE_LABEL} each. You can remove or
                replace each image before submitting.
              </p>
            </div>

            <ImageUploadStatus
              isUploading={isPreviewUploading}
              uploadingLabel={
                form.previewImages.length > 0
                  ? "Uploading preview image(s)..."
                  : "Uploading preview images..."
              }
              error={previewUploadError}
            />
            {fieldErrors.previewImages ? (
              <p role="alert" className="text-xs text-destructive">
                {fieldErrors.previewImages}
              </p>
            ) : null}

            {form.previewImages.length === 0 ? (
              <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                No preview images uploaded yet.
              </p>
            ) : (
              <ul className="space-y-3" aria-label="Product preview images">
                {form.previewImages.map((image, index) => {
                  const inputId = `productPreviewImageReplace-${index}`;
                  return (
                    <li key={`${image.storageKey}-${index}`} className="rounded-md border p-3">
                      <div className="overflow-hidden rounded-md border bg-muted/30 p-2">
                        {/* eslint-disable-next-line @next/next/no-img-element -- uploaded public image URLs can use arbitrary hosts. */}
                        <img
                          src={image.url}
                          alt={`Preview image ${index + 1} preview`}
                          className="h-28 w-full max-w-xs rounded object-contain"
                        />
                      </div>
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                        <div className="flex-1 space-y-1">
                          <label htmlFor={inputId} className="text-xs font-medium">
                            Replace preview image {index + 1}
                          </label>
                          <Input
                            id={inputId}
                            type="file"
                            accept={imageAccept}
                            onChange={(event) => {
                              const file = event.currentTarget.files?.[0];
                              event.currentTarget.value = "";
                              if (file) {
                                void handleReplacePreviewFile(index, file);
                              }
                            }}
                            disabled={isSaving || isPreviewUploading}
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removePreviewImage(index)}
                          disabled={isSaving || isPreviewUploading}
                        >
                          Remove
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-xl">Digital file metadata</CardTitle>
          <CardDescription>
            Describe the downloadable file you plan to upload. No digital file is uploaded or stored
            in this task.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 pt-6 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="productOriginalFileName" className="text-sm font-medium">
              Original File Name{" "}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Input
              id="productOriginalFileName"
              value={form.originalFileName}
              onChange={(event) => updateField("originalFileName", event.target.value)}
              maxLength={PRODUCT_FILE_NAME_MAX_LENGTH}
              placeholder="creator-bundle.zip"
              autoComplete="off"
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.originalFileName)}
              aria-describedby={
                fieldErrors.originalFileName ? fieldErrorId("originalFileName") : undefined
              }
            />
            {fieldErrors.originalFileName ? (
              <p
                id={fieldErrorId("originalFileName")}
                role="alert"
                className="text-xs text-destructive"
              >
                {fieldErrors.originalFileName}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label htmlFor="productMimeType" className="text-sm font-medium">
              MIME Type <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Input
              id="productMimeType"
              value={form.mimeType}
              onChange={(event) => updateField("mimeType", event.target.value)}
              maxLength={PRODUCT_IMAGE_MIME_TYPE_MAX_LENGTH}
              placeholder="application/zip"
              autoComplete="off"
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.mimeType)}
              aria-describedby={fieldErrors.mimeType ? fieldErrorId("mimeType") : undefined}
            />
            {fieldErrors.mimeType ? (
              <p id={fieldErrorId("mimeType")} role="alert" className="text-xs text-destructive">
                {fieldErrors.mimeType}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label htmlFor="productFileSize" className="text-sm font-medium">
              File Size
            </label>
            <Input
              id="productFileSize"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={form.fileSize}
              onChange={(event) => updateField("fileSize", event.target.value)}
              placeholder="1048576"
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.fileSize)}
              aria-describedby={
                fieldErrors.fileSize ? fieldErrorId("fileSize") : "productFileSize-hint"
              }
            />
            <p id="productFileSize-hint" className="text-xs text-muted-foreground">
              Numeric file size (for example, bytes).
            </p>
            {fieldErrors.fileSize ? (
              <p id={fieldErrorId("fileSize")} role="alert" className="text-xs text-destructive">
                {fieldErrors.fileSize}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label htmlFor="productFileType" className="text-sm font-medium">
              File Type
            </label>
            <Input
              id="productFileType"
              value={form.fileType}
              onChange={(event) => updateField("fileType", event.target.value)}
              maxLength={PRODUCT_FILE_TYPE_MAX_LENGTH}
              placeholder="ZIP archive"
              autoComplete="off"
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.fileType)}
              aria-describedby={fieldErrors.fileType ? fieldErrorId("fileType") : undefined}
            />
            {fieldErrors.fileType ? (
              <p id={fieldErrorId("fileType")} role="alert" className="text-xs text-destructive">
                {fieldErrors.fileType}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-xl">Pricing</CardTitle>
          <CardDescription>
            Enter prices in USD. An optional discount must be lower than the regular price.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 pt-6 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="productRegularPrice" className="text-sm font-medium">
              Regular Price
            </label>
            <Input
              id="productRegularPrice"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={form.regularPrice}
              onChange={(event) => updateField("regularPrice", event.target.value)}
              placeholder="29.00"
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.regularPrice)}
              aria-describedby={fieldErrors.regularPrice ? fieldErrorId("regularPrice") : undefined}
            />
            {fieldErrors.regularPrice ? (
              <p
                id={fieldErrorId("regularPrice")}
                role="alert"
                className="text-xs text-destructive"
              >
                {fieldErrors.regularPrice}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label htmlFor="productDiscountPrice" className="text-sm font-medium">
              Discount Price <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Input
              id="productDiscountPrice"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={form.discountPrice}
              onChange={(event) => updateField("discountPrice", event.target.value)}
              placeholder="19.00"
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.discountPrice)}
              aria-describedby={
                fieldErrors.discountPrice ? fieldErrorId("discountPrice") : undefined
              }
            />
            {fieldErrors.discountPrice ? (
              <p
                id={fieldErrorId("discountPrice")}
                role="alert"
                className="text-xs text-destructive"
              >
                {fieldErrors.discountPrice}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-xl">Tags</CardTitle>
          <CardDescription>
            Add up to {PRODUCT_TAGS_MAX_COUNT} tags to help identify your product. Empty and
            duplicate tags are not added.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-6">
          <div className="space-y-2">
            <label htmlFor="productTagInput" className="text-sm font-medium">
              Add a tag
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="productTagInput"
                value={tagInput}
                onChange={(event) => {
                  setTagInput(event.target.value);
                  setTagError(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    handleAddTag();
                  }
                }}
                maxLength={PRODUCT_TAG_MAX_LENGTH}
                placeholder="templates"
                autoComplete="off"
                disabled={isSaving || form.tags.length >= PRODUCT_TAGS_MAX_COUNT}
                aria-invalid={Boolean(tagError || fieldErrors.tags)}
                aria-describedby={tagError ? "product-tag-error" : undefined}
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleAddTag}
                disabled={isSaving || form.tags.length >= PRODUCT_TAGS_MAX_COUNT}
              >
                Add tag
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {form.tags.length} of {PRODUCT_TAGS_MAX_COUNT} tags added. Press Enter or use Add tag.
            </p>
            {tagError ? (
              <p id="product-tag-error" role="alert" className="text-xs text-destructive">
                {tagError}
              </p>
            ) : null}
            {fieldErrors.tags ? (
              <p role="alert" className="text-xs text-destructive">
                {fieldErrors.tags}
              </p>
            ) : null}
          </div>

          {form.tags.length > 0 ? (
            <ul className="flex flex-wrap gap-2" aria-label="Product tags">
              {form.tags.map((tag) => (
                <li
                  key={tag}
                  className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                >
                  <span>{tag}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    disabled={isSaving}
                    aria-label={`Remove tag ${tag}`}
                    className="rounded-full p-0.5 transition hover:bg-primary/20 disabled:opacity-50"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No tags added yet.</p>
          )}
        </CardContent>
      </Card>

      <div className="rounded-md border bg-muted/30 p-4 text-sm text-muted-foreground">
        {mode === "create"
          ? "Status and seller identity are server-controlled. New products are always submitted as Pending Review."
          : "Important updates may return this product to Pending Review and clear any previous rejection reason. Product status cannot be edited here."}
      </div>

      {formError ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {formError}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" disabled={isSaving || isUploading}>
          {isSaving
            ? mode === "create"
              ? "Creating product..."
              : "Saving changes..."
            : isUploading
              ? "Uploading images..."
              : mode === "create"
                ? "Create product"
                : "Save changes"}
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard/seller/products">Cancel</Link>
        </Button>
      </div>
    </form>
  );
}
