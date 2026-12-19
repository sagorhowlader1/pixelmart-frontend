import {
  API_ROUTES,
  PRODUCT_IMAGE_MAX_SIZE_BYTES,
  PRODUCT_IMAGE_UPLOAD_FIELD_NAME,
  isProductImageMimeType,
  type ProductImageMetadata,
  type ProductImageUploadResponse,
} from "@pixelmart/shared";

import { getApiJwt } from "./auth-client";

export class ImageUploadApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  public constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ImageUploadApiError";
    this.status = status;
    this.code = code;
  }
}

interface ApiResponse<TData> {
  success: true;
  data: TData;
}

interface ApiFailure {
  error?: { code?: string; message?: string };
}

export function validateImageFileForUpload(
  file: Pick<File, "name" | "size" | "type">,
): string | null {
  if (file.size <= 0) {
    return "Choose a non-empty image file.";
  }

  if (file.size > PRODUCT_IMAGE_MAX_SIZE_BYTES) {
    return "Image is too large. Choose a JPEG, PNG, or WebP file up to 5 MB.";
  }

  if (file.type && !isProductImageMimeType(file.type)) {
    return "Only JPEG, PNG, and WebP images are supported.";
  }

  return null;
}

export async function uploadProductImage(
  apiBaseUrl: string,
  file: File,
): Promise<ProductImageMetadata> {
  const validationError = validateImageFileForUpload(file);
  if (validationError) {
    const code =
      file.size > PRODUCT_IMAGE_MAX_SIZE_BYTES
        ? "IMAGE_TOO_LARGE"
        : file.type && !isProductImageMimeType(file.type)
          ? "INVALID_IMAGE_TYPE"
          : "IMAGE_REQUIRED";
    throw new ImageUploadApiError(400, code, validationError);
  }

  let token: string;
  try {
    token = await getApiJwt();
  } catch {
    throw new ImageUploadApiError(
      401,
      "UNAUTHENTICATED",
      "Your session expired. Sign in again to upload images.",
    );
  }

  const formData = new FormData();
  formData.append(PRODUCT_IMAGE_UPLOAD_FIELD_NAME, file, file.name);

  const response = await fetch(`${apiBaseUrl}${API_ROUTES.PRODUCTS.UPLOAD_IMAGE}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const payload = (await response.json().catch(() => null)) as
    ApiResponse<ProductImageUploadResponse> | ApiFailure | null;

  if (!response.ok || !payload || !("success" in payload)) {
    const failure = payload as ApiFailure | null;
    throw new ImageUploadApiError(
      response.status,
      failure?.error?.code ?? "REQUEST_FAILED",
      failure?.error?.message ?? "The image could not be uploaded.",
    );
  }

  return payload.data.image;
}

export function friendlyImageUploadError(error: unknown): string {
  if (error instanceof ImageUploadApiError) {
    const messages: Record<string, string> = {
      IMAGE_REQUIRED: "Choose an image file to upload.",
      INVALID_IMAGE_TYPE: "Only JPEG, PNG, and WebP images are supported.",
      IMAGE_TOO_LARGE: "Image is too large. Choose a JPEG, PNG, or WebP file up to 5 MB.",
      INVALID_IMAGE_UPLOAD: "Upload one image file at a time.",
      IMAGE_UPLOAD_NOT_CONFIGURED: "Image uploads are not configured on the server yet.",
      IMAGE_UPLOAD_FAILED: "The image upload service is unavailable. Try again.",
      UNAUTHENTICATED: "Your session expired. Sign in again to upload images.",
      FORBIDDEN: "Only Seller accounts can upload product images.",
      ACCOUNT_BLOCKED: "This account is blocked.",
      REQUEST_FAILED: "The image could not be uploaded. Try again.",
    };

    return messages[error.code] ?? error.message;
  }

  return "We couldn't upload that image. Check your connection and try again.";
}
