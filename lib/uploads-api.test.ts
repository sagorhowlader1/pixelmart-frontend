import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PRODUCT_IMAGE_MAX_SIZE_BYTES, type ProductImageMetadata } from "@pixelmart/shared";

vi.mock("./auth-client", () => ({
  getApiJwt: vi.fn(async () => "test-jwt"),
}));

import { getApiJwt } from "./auth-client";
import {
  friendlyImageUploadError,
  ImageUploadApiError,
  uploadProductImage,
  validateImageFileForUpload,
} from "./uploads-api";

const API_BASE = "http://api.test";

const uploadedImage: ProductImageMetadata = {
  url: "https://i.ibb.co/img-1/product.png",
  storageKey: "imgbb/img-1",
  mimeType: "image/png",
  size: 4,
  width: 800,
  height: 600,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function imageFile(name = "thumb.png", type = "image/png", size = 4): File {
  return new File([new Uint8Array(size)], name, { type });
}

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.mocked(getApiJwt).mockReset();
  vi.mocked(getApiJwt).mockResolvedValue("test-jwt");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("validateImageFileForUpload", () => {
  it("accepts supported image types within the size limit", () => {
    expect(validateImageFileForUpload(imageFile("a.png", "image/png"))).toBeNull();
    expect(validateImageFileForUpload(imageFile("a.jpg", "image/jpeg"))).toBeNull();
    expect(validateImageFileForUpload(imageFile("a.webp", "image/webp"))).toBeNull();
  });

  it("rejects empty, unsupported, and oversized files", () => {
    expect(validateImageFileForUpload(imageFile("empty.png", "image/png", 0))).toContain(
      "non-empty",
    );
    expect(validateImageFileForUpload(imageFile("a.gif", "image/gif", 10))).toBe(
      "Only JPEG, PNG, and WebP images are supported.",
    );
    expect(
      validateImageFileForUpload(
        imageFile("large.png", "image/png", PRODUCT_IMAGE_MAX_SIZE_BYTES + 1),
      ),
    ).toContain("5 MB");
  });
});

describe("uploadProductImage", () => {
  it("uploads a seller image as multipart form data with bearer authentication", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ success: true, data: { image: uploadedImage } }, 201),
    );
    const file = imageFile("product.png", "image/png", 4);

    const result = await uploadProductImage(API_BASE, file);

    expect(result).toEqual(uploadedImage);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/products/images`);
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ Authorization: "Bearer test-jwt" });
    expect(init.body).toBeInstanceOf(FormData);
    const formData = init.body as FormData;
    const submitted = formData.get("image") as File;
    expect(submitted.name).toBe("product.png");
    expect(submitted.size).toBe(4);
  });

  it("rejects invalid files before sending a request", async () => {
    await expect(
      uploadProductImage(API_BASE, imageFile("bad.gif", "image/gif", 4)),
    ).rejects.toMatchObject({
      name: "ImageUploadApiError",
      status: 400,
      code: "INVALID_IMAGE_TYPE",
    });
    await expect(
      uploadProductImage(
        API_BASE,
        imageFile("large.png", "image/png", PRODUCT_IMAGE_MAX_SIZE_BYTES + 1),
      ),
    ).rejects.toMatchObject({
      name: "ImageUploadApiError",
      status: 400,
      code: "IMAGE_TOO_LARGE",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("throws a typed error for API failures", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          success: false,
          error: {
            code: "IMAGE_UPLOAD_FAILED",
            message: "The image upload service is unavailable.",
          },
        },
        502,
      ),
    );

    await expect(uploadProductImage(API_BASE, imageFile())).rejects.toMatchObject({
      name: "ImageUploadApiError",
      status: 502,
      code: "IMAGE_UPLOAD_FAILED",
    });
  });

  it("falls back to REQUEST_FAILED when the response has no JSON error payload", async () => {
    fetchMock.mockResolvedValueOnce(new Response("not json", { status: 500 }));

    await expect(uploadProductImage(API_BASE, imageFile())).rejects.toMatchObject({
      status: 500,
      code: "REQUEST_FAILED",
    });
  });

  it("reports an expired session when the API token cannot be acquired", async () => {
    vi.mocked(getApiJwt).mockRejectedValueOnce(new Error("Sign in again"));
    await expect(uploadProductImage(API_BASE, imageFile())).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHENTICATED",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("friendlyImageUploadError", () => {
  it("maps upload error codes to user-facing messages", () => {
    expect(friendlyImageUploadError(new ImageUploadApiError(400, "INVALID_IMAGE_TYPE", "x"))).toBe(
      "Only JPEG, PNG, and WebP images are supported.",
    );
    expect(
      friendlyImageUploadError(new ImageUploadApiError(413, "IMAGE_TOO_LARGE", "x")),
    ).toContain("5 MB");
    expect(friendlyImageUploadError(new ImageUploadApiError(502, "IMAGE_UPLOAD_FAILED", "x"))).toBe(
      "The image upload service is unavailable. Try again.",
    );
    expect(
      friendlyImageUploadError(new ImageUploadApiError(503, "IMAGE_UPLOAD_NOT_CONFIGURED", "x")),
    ).toBe("Image uploads are not configured on the server yet.");
    expect(friendlyImageUploadError(new Error("network"))).toBe(
      "We couldn't upload that image. Check your connection and try again.",
    );
  });
});
