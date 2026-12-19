import { describe, expect, it } from "vitest";

import type { ProductImageMetadata, ProductView } from "@pixelmart/shared";

import {
  addProductTag,
  buildProductCreatePayload,
  buildProductUpdatePayload,
  CREATE_UPLOAD_BLOCKED_MESSAGE,
  EDIT_UPLOAD_BLOCKED_MESSAGE,
  emptyProductFormState,
  NO_PRODUCT_CHANGES_MESSAGE,
  productToFormState,
  removeProductTag,
  validateProductForm,
  type ProductFormState,
} from "./product-form";

const CATEGORY_ID = "507f1f77bcf86cd799439013";

const thumbnailImage: ProductImageMetadata = {
  url: "https://i.ibb.co/thumb-1/thumb.png",
  storageKey: "imgbb/thumb-1",
  mimeType: "image/png",
  size: 1024,
  width: 800,
  height: 600,
  alt: "Bundle thumbnail",
};

const previewImage1: ProductImageMetadata = {
  url: "https://i.ibb.co/preview-1/preview-1.png",
  storageKey: "imgbb/preview-1",
  mimeType: "image/png",
  size: 2048,
  width: 1200,
  height: 900,
};

const previewImage2: ProductImageMetadata = {
  url: "https://i.ibb.co/preview-2/preview-2.jpg",
  storageKey: "imgbb/preview-2",
  mimeType: "image/jpeg",
  size: 3072,
  width: 1000,
  height: 800,
};

const validForm: ProductFormState = {
  name: "Pro Creator Bundle",
  categoryId: CATEGORY_ID,
  shortDescription: "A compact description.",
  fullDescription: "A longer description of everything included in the bundle.",
  thumbnail: thumbnailImage,
  previewImages: [previewImage1, previewImage2],
  originalFileName: "bundle.zip",
  mimeType: "application/zip",
  fileSize: "2048",
  fileType: "ZIP archive",
  regularPrice: "29",
  discountPrice: "19",
  tags: ["templates", "creative"],
};

const storedProduct: ProductView = {
  id: "507f1f77bcf86cd799439011",
  sellerId: "507f1f77bcf86cd799439012",
  categoryId: CATEGORY_ID,
  name: "Pro Creator Bundle",
  slug: "pro-creator-bundle",
  shortDescription: "A compact description.",
  fullDescription: "A longer description of everything included in the bundle.",
  thumbnail: thumbnailImage,
  previewImages: [previewImage1, previewImage2],
  digitalFile: {
    originalName: "bundle.zip",
    mimeType: "application/zip",
    size: 2048,
  },
  regularPrice: 29,
  discountPrice: 19,
  tags: ["templates", "creative"],
  fileType: "ZIP archive",
  fileSize: 2048,
  status: "PENDING_REVIEW",
  rejectionReason: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

describe("validateProductForm", () => {
  it("accepts a complete valid product form and normalizes values", () => {
    const result = validateProductForm(validForm);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toMatchObject({
        name: "Pro Creator Bundle",
        categoryId: CATEGORY_ID,
        regularPrice: 29,
        discountPrice: 19,
        fileSize: 2048,
        tags: ["templates", "creative"],
      });
      expect(result.data.thumbnail).toEqual(thumbnailImage);
      expect(result.data.previewImages).toEqual([previewImage1, previewImage2]);
    }
  });

  it("reports field-level errors for invalid basic and upload metadata fields", () => {
    const result = validateProductForm({
      ...emptyProductFormState(),
      name: "",
      categoryId: "not-an-object-id",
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
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.fieldErrors).toMatchObject({
        name: "Product name is required",
        categoryId: "Category ID must be a valid MongoDB ObjectId",
        shortDescription: "Short description is required",
        fullDescription: "Full description is required",
        thumbnail: "Upload a product thumbnail.",
        fileSize: "File size is required.",
        fileType: "File type is required",
        regularPrice: "Regular price is required.",
        tags: "Add at least one tag",
      });
      expect(result.fieldErrors.originalFileName).toBeUndefined();
      expect(result.fieldErrors.mimeType).toBeUndefined();
    }
  });

  it("rejects invalid image metadata and too many preview images", () => {
    const invalidThumbnail = validateProductForm({
      ...validForm,
      thumbnail: {
        ...thumbnailImage,
        url: "ftp://example.com/thumb.png",
      },
    });
    expect(invalidThumbnail.success).toBe(false);
    if (!invalidThumbnail.success) {
      expect(invalidThumbnail.fieldErrors.thumbnail).toBe("URL must use HTTP or HTTPS");
    }

    const tooManyPreviews = validateProductForm({
      ...validForm,
      previewImages: Array.from({ length: 11 }, (_, index) => ({
        ...previewImage1,
        url: `https://i.ibb.co/preview/preview-${index}.png`,
        storageKey: `imgbb/preview-${index}`,
      })),
    });
    expect(tooManyPreviews.success).toBe(false);
    if (!tooManyPreviews.success) {
      expect(tooManyPreviews.fieldErrors.previewImages).toContain("up to 10");
    }
  });

  it("rejects non-positive prices and a discount that is not lower than the regular price", () => {
    const nonPositive = validateProductForm({
      ...validForm,
      regularPrice: "-5",
      discountPrice: "",
    });
    expect(nonPositive.success).toBe(false);
    if (!nonPositive.success) {
      expect(nonPositive.fieldErrors.regularPrice).toBe("Price must be greater than 0");
    }

    const invalidPair = validateProductForm({
      ...validForm,
      regularPrice: "10",
      discountPrice: "10",
    });
    expect(invalidPair.success).toBe(false);
    if (!invalidPair.success) {
      expect(invalidPair.fieldErrors.discountPrice).toBe(
        "Discount price must be lower than the regular price.",
      );
    }
  });

  it("rejects duplicate tags", () => {
    const duplicateTags = validateProductForm({
      ...validForm,
      tags: ["templates", "Templates"],
    });
    expect(duplicateTags.success).toBe(false);
    if (!duplicateTags.success) {
      expect(duplicateTags.fieldErrors.tags).toBe("Remove duplicate tags before saving.");
    }
  });
});

describe("tag helpers", () => {
  it("adds trimmed tags and prevents empty or duplicate tags", () => {
    const first = addProductTag([], "  templates  ");
    expect(first).toEqual({ tags: ["templates"], error: null });

    const duplicate = addProductTag(first.tags, "TEMPLATES");
    expect(duplicate.tags).toEqual(["templates"]);
    expect(duplicate.error).toBe("That tag has already been added.");

    const empty = addProductTag(first.tags, "   ");
    expect(empty.tags).toEqual(["templates"]);
    expect(empty.error).toBe("Enter a tag before adding it.");
  });

  it("rejects a tag longer than the shared limit and prevents removing unrelated tags", () => {
    const tooLong = addProductTag([], "a".repeat(51));
    expect(tooLong.error).toBe("Tag is too long");

    expect(removeProductTag(["one", "two"], "one")).toEqual(["two"]);
  });
});

describe("buildProductCreatePayload", () => {
  it("blocks submission when secure digital file storage is unavailable", () => {
    const result = buildProductCreatePayload(validForm, {
      allowDevelopmentPlaceholders: false,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.generalError).toBe(CREATE_UPLOAD_BLOCKED_MESSAGE);
      expect(result.fieldErrors).toEqual({});
    }
  });

  it("validates the form before reporting the digital file dependency", () => {
    const result = buildProductCreatePayload(
      { ...validForm, name: "" },
      { allowDevelopmentPlaceholders: false },
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.name).toBe("Product name is required");
      expect(result.generalError).toBeNull();
    }
  });

  it("requires an uploaded thumbnail before building a create payload", () => {
    const result = buildProductCreatePayload(
      { ...validForm, thumbnail: null },
      { allowDevelopmentPlaceholders: true },
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.thumbnail).toBe("Upload a product thumbnail.");
      expect(result.generalError).toBeNull();
    }
  });

  it("builds a schema-valid development payload using real uploaded image metadata", () => {
    const result = buildProductCreatePayload(validForm, {
      allowDevelopmentPlaceholders: true,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.usedDevelopmentPlaceholders).toBe(true);
      expect(result.payload).toMatchObject({
        name: "Pro Creator Bundle",
        categoryId: CATEGORY_ID,
        regularPrice: 29,
        discountPrice: 19,
        fileSize: 2048,
        fileType: "ZIP archive",
        tags: ["templates", "creative"],
      });
      expect(result.payload.thumbnail).toEqual(thumbnailImage);
      expect(result.payload.thumbnail.storageKey).toBe("imgbb/thumb-1");
      expect(result.payload.thumbnail.storageKey).not.toMatch(/^dev-placeholder\//);
      expect(result.payload.previewImages).toEqual([previewImage1, previewImage2]);
      expect(result.payload.previewImages[0]?.storageKey).toBe("imgbb/preview-1");
      expect(result.payload.digitalFile).toEqual({
        storageKey: expect.stringMatching(/^dev-placeholder\/digital-file\//),
        originalName: "bundle.zip",
        mimeType: "application/zip",
        size: 2048,
      });
      expect(result.payload).not.toHaveProperty("sellerId");
      expect(result.payload).not.toHaveProperty("status");
      expect(result.payload).not.toHaveProperty("slug");
    }
  });
});

describe("buildProductUpdatePayload", () => {
  it("populates form state from a loaded product", () => {
    const form = productToFormState(storedProduct);

    expect(form).toMatchObject({
      name: storedProduct.name,
      categoryId: CATEGORY_ID,
      originalFileName: "bundle.zip",
      mimeType: "application/zip",
      fileSize: "2048",
      fileType: "ZIP archive",
      regularPrice: "29",
      discountPrice: "19",
      tags: ["templates", "creative"],
    });
    expect(form.thumbnail).toEqual(thumbnailImage);
    expect(form.previewImages).toEqual([previewImage1, previewImage2]);
  });

  it("uses the top-level file size when digital file metadata has no size", () => {
    const form = productToFormState({
      ...storedProduct,
      digitalFile: {},
      fileSize: 4096,
    });
    expect(form.fileSize).toBe("4096");
  });

  it("reports no changes when the edit form matches the stored product", () => {
    const result = buildProductUpdatePayload(validForm, storedProduct, {
      allowDevelopmentPlaceholders: false,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.generalError).toBe(NO_PRODUCT_CHANGES_MESSAGE);
    }
  });

  it("sends only changed non-upload fields", () => {
    const result = buildProductUpdatePayload(
      {
        ...validForm,
        name: "Updated Creator Bundle",
        regularPrice: "39",
        discountPrice: "",
        tags: ["templates"],
      },
      storedProduct,
      { allowDevelopmentPlaceholders: false },
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.usedDevelopmentPlaceholders).toBe(false);
      expect(result.payload).toEqual({
        name: "Updated Creator Bundle",
        regularPrice: 39,
        discountPrice: null,
        tags: ["templates"],
      });
    }
  });

  it("allows replacing the thumbnail and preview images with uploaded metadata", () => {
    const newThumbnail: ProductImageMetadata = {
      url: "https://i.ibb.co/new-thumb/thumb.webp",
      storageKey: "imgbb/new-thumb",
      mimeType: "image/webp",
      size: 4096,
      width: 1024,
      height: 768,
    };
    const newPreview: ProductImageMetadata = {
      url: "https://i.ibb.co/new-preview/preview.jpg",
      storageKey: "imgbb/new-preview",
      mimeType: "image/jpeg",
      size: 5120,
      width: 1440,
      height: 1080,
    };

    const result = buildProductUpdatePayload(
      {
        ...validForm,
        thumbnail: newThumbnail,
        previewImages: [previewImage1, newPreview],
      },
      storedProduct,
      { allowDevelopmentPlaceholders: false },
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.usedDevelopmentPlaceholders).toBe(false);
      expect(result.payload).toEqual({
        thumbnail: newThumbnail,
        previewImages: [previewImage1, newPreview],
      });
    }
  });

  it("allows removing existing preview images without creating storage keys", () => {
    const result = buildProductUpdatePayload(
      {
        ...validForm,
        previewImages: [previewImage1],
      },
      storedProduct,
      { allowDevelopmentPlaceholders: false },
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.usedDevelopmentPlaceholders).toBe(false);
      expect(result.payload.previewImages).toEqual([previewImage1]);
      expect(result.payload).not.toHaveProperty("thumbnail");
    }
  });

  it("blocks digital file metadata changes without secure private storage", () => {
    const result = buildProductUpdatePayload(
      { ...validForm, originalFileName: "new-bundle.zip" },
      storedProduct,
      { allowDevelopmentPlaceholders: false },
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.generalError).toBe(EDIT_UPLOAD_BLOCKED_MESSAGE);
    }
  });

  it("generates development-only placeholders for digital file metadata changes", () => {
    const newThumbnail: ProductImageMetadata = {
      ...thumbnailImage,
      url: "https://i.ibb.co/new-thumb/thumb.png",
      storageKey: "imgbb/new-thumb",
    };

    const result = buildProductUpdatePayload(
      {
        ...validForm,
        thumbnail: newThumbnail,
        originalFileName: "new-bundle.zip",
      },
      storedProduct,
      { allowDevelopmentPlaceholders: true },
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.usedDevelopmentPlaceholders).toBe(true);
      expect(result.payload.thumbnail).toEqual(newThumbnail);
      expect(result.payload.thumbnail?.storageKey).toBe("imgbb/new-thumb");
      expect(result.payload.digitalFile).toMatchObject({
        storageKey: expect.stringMatching(/^dev-placeholder\/digital-file\//),
        originalName: "new-bundle.zip",
        mimeType: "application/zip",
        size: 2048,
      });
    }
  });

  it("validates the merged price pair when only regular price changes", () => {
    const result = buildProductUpdatePayload({ ...validForm, regularPrice: "15" }, storedProduct, {
      allowDevelopmentPlaceholders: false,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.discountPrice).toBe(
        "Discount price must be lower than the regular price.",
      );
    }
  });
});
