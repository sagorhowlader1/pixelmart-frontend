import {
  PRODUCT_PREVIEW_IMAGES_MAX_COUNT,
  PRODUCT_TAGS_MAX_COUNT,
  isValidProductPricePair,
  productCreateSchema,
  productImageMetadataSchema,
  productPreviewImagesSchema,
  productTagSchema,
  productUpdateSchema,
  type ProductCreateData,
  type ProductImageMetadata,
  type ProductUpdateData,
  type ProductView,
} from "@pixelmart/shared";

export interface ProductFormState {
  name: string;
  categoryId: string;
  shortDescription: string;
  fullDescription: string;
  thumbnail: ProductImageMetadata | null;
  previewImages: ProductImageMetadata[];
  originalFileName: string;
  mimeType: string;
  fileSize: string;
  fileType: string;
  regularPrice: string;
  discountPrice: string;
  tags: string[];
}

export interface NormalizedProductForm {
  name: string;
  categoryId: string;
  shortDescription: string;
  fullDescription: string;
  thumbnail: ProductImageMetadata;
  previewImages: ProductImageMetadata[];
  originalFileName?: string;
  mimeType?: string;
  fileSize: number;
  fileType: string;
  regularPrice: number;
  discountPrice?: number;
  tags: string[];
}

export type ProductFormValidationResult =
  | { success: true; data: NormalizedProductForm }
  | { success: false; fieldErrors: Record<string, string> };

export type ProductPayloadResult<TPayload> =
  | { ok: true; payload: TPayload; usedDevelopmentPlaceholders: boolean }
  | { ok: false; fieldErrors: Record<string, string>; generalError: string | null };

export const CREATE_UPLOAD_BLOCKED_MESSAGE =
  "Product images can now be uploaded securely, but secure private digital file storage is not implemented yet, so new products cannot be submitted in this environment. You can still upload images and complete the form to see validation feedback.";

export const EDIT_UPLOAD_BLOCKED_MESSAGE =
  "Changing digital file metadata requires secure private file storage, which is not implemented yet. You can still update product images and other details.";

export const NO_PRODUCT_CHANGES_MESSAGE = "No changes to save.";

export function emptyProductFormState(): ProductFormState {
  return {
    name: "",
    categoryId: "",
    shortDescription: "",
    fullDescription: "",
    thumbnail: null,
    previewImages: [],
    originalFileName: "",
    mimeType: "",
    fileSize: "",
    fileType: "",
    regularPrice: "",
    discountPrice: "",
    tags: [],
  };
}

export function productToFormState(product: ProductView): ProductFormState {
  return {
    name: product.name,
    categoryId: product.categoryId,
    shortDescription: product.shortDescription,
    fullDescription: product.fullDescription,
    thumbnail: { ...product.thumbnail },
    previewImages: product.previewImages.map((image) => ({ ...image })),
    originalFileName: product.digitalFile.originalName ?? "",
    mimeType: product.digitalFile.mimeType ?? "",
    fileSize: String(product.digitalFile.size ?? product.fileSize),
    fileType: product.fileType,
    regularPrice: String(product.regularPrice),
    discountPrice:
      product.discountPrice === null || product.discountPrice === undefined
        ? ""
        : String(product.discountPrice),
    tags: [...product.tags],
  };
}

interface SchemaIssue {
  path?: PropertyKey[];
  message?: string;
}

interface SafeParser<T> {
  safeParse(
    value: unknown,
  ): { success: true; data: T } | { success: false; error: { issues: ReadonlyArray<SchemaIssue> } };
}

function firstIssueMessage(issues: ReadonlyArray<SchemaIssue>, fallback: string): string {
  return issues[0]?.message ?? fallback;
}

function parseNumberInput(
  raw: string,
  label: string,
): { ok: true; value: number } | { ok: false; message: string } {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return { ok: false, message: `${label} is required.` };
  }

  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    return { ok: false, message: `${label} must be a valid number.` };
  }

  return { ok: true, value };
}

function parseWithSchema<T>(
  schema: SafeParser<T>,
  value: unknown,
  fallback: string,
): { ok: true; value: T } | { ok: false; message: string } {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    return { ok: false, message: firstIssueMessage(parsed.error.issues, fallback) };
  }

  return { ok: true, value: parsed.data };
}

export function validateProductForm(form: ProductFormState): ProductFormValidationResult {
  const fieldErrors: Record<string, string> = {};
  const shape = productCreateSchema.shape;

  const name = parseWithSchema(shape.name, form.name, "Invalid product name.");
  if (!name.ok) {
    fieldErrors.name = name.message;
  }

  const categoryId = parseWithSchema(shape.categoryId, form.categoryId, "Choose a valid category.");
  if (!categoryId.ok) {
    fieldErrors.categoryId = categoryId.message;
  }

  const shortDescription = parseWithSchema(
    shape.shortDescription,
    form.shortDescription,
    "Invalid short description.",
  );
  if (!shortDescription.ok) {
    fieldErrors.shortDescription = shortDescription.message;
  }

  const fullDescription = parseWithSchema(
    shape.fullDescription,
    form.fullDescription,
    "Invalid full description.",
  );
  if (!fullDescription.ok) {
    fieldErrors.fullDescription = fullDescription.message;
  }

  let thumbnailValue: ProductImageMetadata | undefined;
  if (!form.thumbnail) {
    fieldErrors.thumbnail = "Upload a product thumbnail.";
  } else {
    const thumbnail = parseWithSchema(
      productImageMetadataSchema,
      form.thumbnail,
      "Invalid thumbnail image.",
    );
    if (!thumbnail.ok) {
      fieldErrors.thumbnail = thumbnail.message;
    } else {
      thumbnailValue = thumbnail.value;
    }
  }

  let previewImagesValue: ProductImageMetadata[] = [];
  if (form.previewImages.length > PRODUCT_PREVIEW_IMAGES_MAX_COUNT) {
    fieldErrors.previewImages = `You can add up to ${PRODUCT_PREVIEW_IMAGES_MAX_COUNT} preview images.`;
  } else {
    const previewImages = parseWithSchema(
      productPreviewImagesSchema,
      form.previewImages,
      "Invalid preview images.",
    );
    if (!previewImages.ok) {
      fieldErrors.previewImages = previewImages.message;
    } else {
      previewImagesValue = previewImages.value;
    }
  }

  const originalFileName = parseWithSchema(
    shape.digitalFile.shape.originalName,
    form.originalFileName.trim() === "" ? undefined : form.originalFileName,
    "Invalid original file name.",
  );
  if (!originalFileName.ok) {
    fieldErrors.originalFileName = originalFileName.message;
  }

  const mimeType = parseWithSchema(
    shape.digitalFile.shape.mimeType,
    form.mimeType.trim() === "" ? undefined : form.mimeType,
    "Invalid file MIME type.",
  );
  if (!mimeType.ok) {
    fieldErrors.mimeType = mimeType.message;
  }

  const fileSizeInput = parseNumberInput(form.fileSize, "File size");
  let fileSizeValue: number | undefined;
  if (!fileSizeInput.ok) {
    fieldErrors.fileSize = fileSizeInput.message;
  } else {
    const parsed = parseWithSchema(shape.fileSize, fileSizeInput.value, "Invalid file size.");
    if (!parsed.ok) {
      fieldErrors.fileSize = parsed.message;
    } else {
      fileSizeValue = parsed.value;
    }
  }

  const fileType = parseWithSchema(shape.fileType, form.fileType, "Invalid file type.");
  if (!fileType.ok) {
    fieldErrors.fileType = fileType.message;
  }

  const regularPriceInput = parseNumberInput(form.regularPrice, "Regular price");
  let regularPriceValue: number | undefined;
  if (!regularPriceInput.ok) {
    fieldErrors.regularPrice = regularPriceInput.message;
  } else {
    const parsed = parseWithSchema(
      shape.regularPrice,
      regularPriceInput.value,
      "Invalid regular price.",
    );
    if (!parsed.ok) {
      fieldErrors.regularPrice = parsed.message;
    } else {
      regularPriceValue = parsed.value;
    }
  }

  let discountPriceValue: number | undefined;
  if (form.discountPrice.trim() !== "") {
    const discountPriceInput = parseNumberInput(form.discountPrice, "Discount price");
    if (!discountPriceInput.ok) {
      fieldErrors.discountPrice = discountPriceInput.message;
    } else {
      const parsed = parseWithSchema(
        shape.discountPrice,
        discountPriceInput.value,
        "Invalid discount price.",
      );
      if (!parsed.ok) {
        fieldErrors.discountPrice = parsed.message;
      } else if (typeof parsed.value === "number") {
        discountPriceValue = parsed.value;
      }
    }
  }

  if (
    regularPriceValue !== undefined &&
    !fieldErrors.discountPrice &&
    !isValidProductPricePair(regularPriceValue, discountPriceValue)
  ) {
    fieldErrors.discountPrice = "Discount price must be lower than the regular price.";
  }

  const tags = parseWithSchema(shape.tags, form.tags, "Add at least one tag.");
  if (!tags.ok) {
    fieldErrors.tags = tags.message;
  } else {
    const seen = new Set<string>();
    for (const tag of tags.value) {
      const key = tag.toLowerCase();
      if (seen.has(key)) {
        fieldErrors.tags = "Remove duplicate tags before saving.";
        break;
      }
      seen.add(key);
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { success: false, fieldErrors };
  }

  return {
    success: true,
    data: {
      name: (name as { ok: true; value: string }).value,
      categoryId: (categoryId as { ok: true; value: string }).value,
      shortDescription: (shortDescription as { ok: true; value: string }).value,
      fullDescription: (fullDescription as { ok: true; value: string }).value,
      thumbnail: thumbnailValue as ProductImageMetadata,
      previewImages: previewImagesValue,
      ...(originalFileName.ok && originalFileName.value
        ? { originalFileName: originalFileName.value }
        : {}),
      ...(mimeType.ok && mimeType.value ? { mimeType: mimeType.value } : {}),
      fileSize: fileSizeValue as number,
      fileType: (fileType as { ok: true; value: string }).value,
      regularPrice: regularPriceValue as number,
      ...(discountPriceValue !== undefined ? { discountPrice: discountPriceValue } : {}),
      tags: (tags as { ok: true; value: string[] }).value,
    },
  };
}

export function addProductTag(
  tags: string[],
  input: string,
): { tags: string[]; error: string | null } {
  const trimmed = input.trim();
  if (trimmed === "") {
    return { tags, error: "Enter a tag before adding it." };
  }

  if (tags.length >= PRODUCT_TAGS_MAX_COUNT) {
    return { tags, error: `You can add up to ${PRODUCT_TAGS_MAX_COUNT} tags.` };
  }

  const parsed = productTagSchema.safeParse(trimmed);
  if (!parsed.success) {
    return {
      tags,
      error: parsed.error.issues[0]?.message ?? "That tag is not valid.",
    };
  }

  const exists = tags.some((tag) => tag.trim().toLowerCase() === parsed.data.toLowerCase());
  if (exists) {
    return { tags, error: "That tag has already been added." };
  }

  return { tags: [...tags, parsed.data], error: null };
}

export function removeProductTag(tags: string[], tag: string): string[] {
  return tags.filter((item) => item !== tag);
}

export function isDevelopmentPlaceholderMode(): boolean {
  return process.env.NODE_ENV === "development";
}

function makeDevelopmentDigitalFileKey(): string {
  const randomId =
    typeof globalThis.crypto !== "undefined" && "randomUUID" in globalThis.crypto
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  return `dev-placeholder/digital-file/${randomId}`;
}

function imageMetadataEqual(left: ProductImageMetadata, right: ProductImageMetadata): boolean {
  return (
    left.url === right.url &&
    left.storageKey === right.storageKey &&
    left.mimeType === right.mimeType &&
    left.size === right.size &&
    left.width === right.width &&
    left.height === right.height &&
    (left.alt ?? "") === (right.alt ?? "")
  );
}

function imageListsEqual(left: ProductImageMetadata[], right: ProductImageMetadata[]): boolean {
  return (
    left.length === right.length &&
    left.every((image, index) => {
      const other = right[index];
      return other !== undefined && imageMetadataEqual(image, other);
    })
  );
}

function arraysEqual(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function mapSchemaIssuesToFieldErrors(issues: ReadonlyArray<SchemaIssue>): {
  fieldErrors: Record<string, string>;
  generalError: string | null;
} {
  const fieldErrors: Record<string, string> = {};
  let generalError: string | null = null;

  for (const issue of issues) {
    const path = issue.path ?? [];
    const first = String(path[0] ?? "");
    const message = issue.message ?? "Invalid value.";
    const fieldMap: Record<string, string> = {
      name: "name",
      categoryId: "categoryId",
      shortDescription: "shortDescription",
      fullDescription: "fullDescription",
      thumbnail: "thumbnail",
      previewImages: "previewImages",
      digitalFile: "fileSize",
      regularPrice: "regularPrice",
      discountPrice: "discountPrice",
      tags: "tags",
      fileType: "fileType",
      fileSize: "fileSize",
    };

    if (fieldMap[first]) {
      fieldErrors[fieldMap[first]] = message;
    } else if (!generalError) {
      generalError = message;
    }
  }

  return { fieldErrors, generalError };
}

function buildCreatePayload(
  data: NormalizedProductForm,
  allowDevelopmentPlaceholders: boolean,
): ProductPayloadResult<ProductCreateData> {
  if (!allowDevelopmentPlaceholders) {
    return {
      ok: false,
      fieldErrors: {},
      generalError: CREATE_UPLOAD_BLOCKED_MESSAGE,
    };
  }

  const candidate = {
    name: data.name,
    categoryId: data.categoryId,
    shortDescription: data.shortDescription,
    fullDescription: data.fullDescription,
    thumbnail: data.thumbnail,
    previewImages: data.previewImages,
    digitalFile: {
      storageKey: makeDevelopmentDigitalFileKey(),
      ...(data.originalFileName ? { originalName: data.originalFileName } : {}),
      ...(data.mimeType ? { mimeType: data.mimeType } : {}),
      size: data.fileSize,
    },
    regularPrice: data.regularPrice,
    ...(data.discountPrice !== undefined ? { discountPrice: data.discountPrice } : {}),
    tags: data.tags,
    fileType: data.fileType,
    fileSize: data.fileSize,
  };

  const parsed = productCreateSchema.safeParse(candidate);
  if (!parsed.success) {
    const mapped = mapSchemaIssuesToFieldErrors(parsed.error.issues);
    return { ok: false, fieldErrors: mapped.fieldErrors, generalError: mapped.generalError };
  }

  return {
    ok: true,
    payload: parsed.data,
    usedDevelopmentPlaceholders: true,
  };
}

export function buildProductCreatePayload(
  form: ProductFormState,
  options: { allowDevelopmentPlaceholders?: boolean } = {},
): ProductPayloadResult<ProductCreateData> {
  const validation = validateProductForm(form);
  if (!validation.success) {
    return { ok: false, fieldErrors: validation.fieldErrors, generalError: null };
  }

  return buildCreatePayload(validation.data, options.allowDevelopmentPlaceholders ?? false);
}

function buildUpdatePayload(
  data: NormalizedProductForm,
  initial: NormalizedProductForm,
  allowDevelopmentPlaceholders: boolean,
): ProductPayloadResult<ProductUpdateData> {
  const payload: ProductUpdateData = {};
  let usedDevelopmentPlaceholders = false;

  if (data.name !== initial.name) {
    payload.name = data.name;
  }
  if (data.categoryId !== initial.categoryId) {
    payload.categoryId = data.categoryId;
  }
  if (data.shortDescription !== initial.shortDescription) {
    payload.shortDescription = data.shortDescription;
  }
  if (data.fullDescription !== initial.fullDescription) {
    payload.fullDescription = data.fullDescription;
  }
  if (data.regularPrice !== initial.regularPrice) {
    payload.regularPrice = data.regularPrice;
  }
  if ((data.discountPrice ?? undefined) !== (initial.discountPrice ?? undefined)) {
    payload.discountPrice = data.discountPrice ?? null;
  }
  if (!arraysEqual(data.tags, initial.tags)) {
    payload.tags = data.tags;
  }
  if (data.fileType !== initial.fileType) {
    payload.fileType = data.fileType;
  }

  if (data.fileSize !== initial.fileSize) {
    payload.fileSize = data.fileSize;
  }

  const digitalFileChanged =
    (data.originalFileName ?? "") !== (initial.originalFileName ?? "") ||
    (data.mimeType ?? "") !== (initial.mimeType ?? "") ||
    data.fileSize !== initial.fileSize;

  if (digitalFileChanged) {
    if (!allowDevelopmentPlaceholders) {
      return {
        ok: false,
        fieldErrors: {},
        generalError: EDIT_UPLOAD_BLOCKED_MESSAGE,
      };
    }

    usedDevelopmentPlaceholders = true;
    payload.digitalFile = {
      storageKey: makeDevelopmentDigitalFileKey(),
      ...(data.originalFileName ? { originalName: data.originalFileName } : {}),
      ...(data.mimeType ? { mimeType: data.mimeType } : {}),
      size: data.fileSize,
    };
  }

  if (!imageMetadataEqual(data.thumbnail, initial.thumbnail)) {
    payload.thumbnail = data.thumbnail;
  }

  if (!imageListsEqual(data.previewImages, initial.previewImages)) {
    payload.previewImages = data.previewImages;
  }

  if (Object.keys(payload).length === 0) {
    return {
      ok: false,
      fieldErrors: {},
      generalError: NO_PRODUCT_CHANGES_MESSAGE,
    };
  }

  const parsed = productUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    const mapped = mapSchemaIssuesToFieldErrors(parsed.error.issues);
    return { ok: false, fieldErrors: mapped.fieldErrors, generalError: mapped.generalError };
  }

  return {
    ok: true,
    payload: parsed.data,
    usedDevelopmentPlaceholders,
  };
}

export function buildProductUpdatePayload(
  form: ProductFormState,
  product: ProductView,
  options: { allowDevelopmentPlaceholders?: boolean } = {},
): ProductPayloadResult<ProductUpdateData> {
  const validation = validateProductForm(form);
  if (!validation.success) {
    return { ok: false, fieldErrors: validation.fieldErrors, generalError: null };
  }

  const initialValidation = validateProductForm(productToFormState(product));
  if (!initialValidation.success) {
    return {
      ok: false,
      fieldErrors: {},
      generalError:
        "The stored product details could not be validated. Reload the page and try again.",
    };
  }

  return buildUpdatePayload(
    validation.data,
    initialValidation.data,
    options.allowDevelopmentPlaceholders ?? false,
  );
}
