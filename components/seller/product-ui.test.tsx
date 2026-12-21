import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  PRODUCT_STATUSES,
  PRODUCT_STATUS_LABELS,
  type CategoryView,
  type ProductView,
} from "@pixelmart/shared";

vi.mock("next/link", () => ({
  default: function MockLink({
    href,
    children,
    ...props
  }: {
    href: string | { pathname?: string };
    children: ReactNode;
    [key: string]: unknown;
  }): React.JSX.Element {
    return (
      <a href={typeof href === "string" ? href : (href.pathname ?? "#")} {...props}>
        {children}
      </a>
    );
  },
}));

import { ImageUploadStatus } from "./image-upload-status";
import { ProductForm } from "./product-form";
import { ProductListContent, ProductPaginationControls } from "./product-list";
import { ProductStatusBadge } from "./product-status-badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const CATEGORY_ID = "507f1f77bcf86cd799439013";

const category: CategoryView = {
  id: CATEGORY_ID,
  name: "Templates",
  slug: "templates",
  description: "Reusable templates.",
  active: true,
  productCount: 2,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

const product: ProductView = {
  id: "507f1f77bcf86cd799439011",
  sellerId: "507f1f77bcf86cd799439012",
  categoryId: CATEGORY_ID,
  name: "Pro Creator Bundle",
  slug: "pro-creator-bundle",
  shortDescription: "A compact description.",
  fullDescription: "A longer description of everything included in the bundle.",
  thumbnail: {
    url: "https://example.com/thumb.png",
    storageKey: "public/stored-thumb.png",
    mimeType: "image/png",
    size: 1024,
  },
  previewImages: [
    {
      url: "https://example.com/preview-1.png",
      storageKey: "public/stored-preview-1.png",
      mimeType: "image/png",
      size: 2048,
    },
  ],
  digitalFile: {
    originalName: "bundle.zip",
    mimeType: "application/zip",
    size: 2048,
  },
  regularPrice: 29,
  discountPrice: 19,
  tags: ["templates"],
  fileType: "ZIP archive",
  fileSize: 2048,
  status: "PENDING_REVIEW",
  rejectionReason: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

const rejectedProduct: ProductView = {
  ...product,
  id: "507f1f77bcf86cd799439014",
  name: "Rejected Asset",
  status: "REJECTED",
  rejectionReason: "Missing license information.",
};

const archivedProduct: ProductView = {
  ...product,
  id: "507f1f77bcf86cd799439015",
  name: "Archived Asset",
  status: "ARCHIVED",
  discountPrice: null,
};

function renderList(
  overrides: Partial<React.ComponentProps<typeof ProductListContent>> = {},
): string {
  return renderToStaticMarkup(
    <ProductListContent
      products={[]}
      categoryNames={{ [CATEGORY_ID]: "Templates" }}
      isLoading={false}
      error={null}
      hasStatusFilter={false}
      busyProductId={null}
      onRetry={() => undefined}
      onClearFilter={() => undefined}
      onArchive={() => undefined}
      {...overrides}
    />,
  );
}

function hasDisabledAttribute(html: string): boolean {
  return /\sdisabled(?:=""|(?=[\s>]))/.test(html);
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("ProductListContent", () => {
  it("renders the loading state", () => {
    const html = renderList({ isLoading: true });

    expect(html).toContain('role="status"');
    expect(html).toContain("Loading your products...");
  });

  it("renders the error state with retry action", () => {
    const html = renderList({ error: "The database is unavailable." });

    expect(html).toContain("We couldn&#x27;t load your products.");
    expect(html).toContain("The database is unavailable.");
    expect(html).toContain("Try again");
  });

  it("renders the empty state with an Add Product link", () => {
    const html = renderList();

    expect(html).toContain("No products yet");
    expect(html).toContain('href="/dashboard/seller/products/add"');
  });

  it("renders a filtered empty state with a clear-filter action", () => {
    const html = renderList({ hasStatusFilter: true });

    expect(html).toContain("No products match this status");
    expect(html).toContain("Clear filter");
  });

  it("renders product details, prices, category, date, edit link, and archive action", () => {
    const html = renderList({ products: [product] });

    expect(html).toContain("Pro Creator Bundle");
    expect(html).toContain("Templates");
    expect(html).toContain("Regular price");
    expect(html).toContain("BDT 29.00");
    expect(html).toContain("Discount price");
    expect(html).toContain("BDT 19.00");
    expect(html).toContain("Pending review");
    expect(html).toContain("Created Jan 1, 2026");
    expect(html).toContain('src="https://example.com/thumb.png"');
    expect(html).toContain('href="/dashboard/seller/products/507f1f77bcf86cd799439011/edit"');
    expect(html).toContain("Archive");
  });

  it("displays the admin rejection reason for rejected products", () => {
    const html = renderList({ products: [rejectedProduct] });

    expect(html).toContain("Rejection reason");
    expect(html).toContain("Missing license information.");
  });

  it("keeps archived products read-only with disabled actions", () => {
    const html = renderList({ products: [archivedProduct] });

    expect(html).not.toContain('href="/dashboard/seller/products/507f1f77bcf86cd799439015/edit"');
    expect(html).toContain("Archived");
    const archiveButton = html.match(/<button[^>]*>Archived<\/button>/)?.[0] ?? "";
    expect(hasDisabledAttribute(archiveButton)).toBe(true);
  });

  it("renders every product status badge label", () => {
    for (const status of PRODUCT_STATUSES) {
      const html = renderToStaticMarkup(<ProductStatusBadge status={status} />);
      expect(html).toContain(PRODUCT_STATUS_LABELS[status]);
    }
  });
});

describe("ProductPaginationControls", () => {
  it("renders range text and button states for a middle page", () => {
    const html = renderToStaticMarkup(
      <ProductPaginationControls
        pagination={{
          page: 2,
          limit: 10,
          total: 25,
          totalPages: 3,
          hasNextPage: true,
          hasPreviousPage: true,
        }}
        isLoading={false}
        onPageChange={() => undefined}
      />,
    );

    expect(html).toContain("Showing 11–20 of 25 products");
    expect(html).toContain("Page 2 of 3");
    const previousButton = html.match(/<button[^>]*>Previous<\/button>/)?.[0] ?? "";
    const nextButton = html.match(/<button[^>]*>Next<\/button>/)?.[0] ?? "";
    expect(hasDisabledAttribute(previousButton)).toBe(false);
    expect(hasDisabledAttribute(nextButton)).toBe(false);
  });

  it("disables navigation buttons at the boundaries and while loading", () => {
    const firstPage = renderToStaticMarkup(
      <ProductPaginationControls
        pagination={{
          page: 1,
          limit: 10,
          total: 12,
          totalPages: 2,
          hasNextPage: true,
          hasPreviousPage: false,
        }}
        isLoading={false}
        onPageChange={() => undefined}
      />,
    );

    expect(firstPage).toContain("Showing 1–10 of 12 products");
    expect(firstPage).toContain("Page 1 of 2");
    const previousButton = firstPage.match(/<button[^>]*>Previous<\/button>/)?.[0] ?? "";
    expect(hasDisabledAttribute(previousButton)).toBe(true);

    const loading = renderToStaticMarkup(
      <ProductPaginationControls
        pagination={{
          page: 1,
          limit: 10,
          total: 12,
          totalPages: 2,
          hasNextPage: true,
          hasPreviousPage: false,
        }}
        isLoading
        onPageChange={() => undefined}
      />,
    );
    const nextButton = loading.match(/<button[^>]*>Next<\/button>/)?.[0] ?? "";
    expect(hasDisabledAttribute(nextButton)).toBe(true);
  });

  it("renders nothing when there are no results", () => {
    const html = renderToStaticMarkup(
      <ProductPaginationControls
        pagination={null}
        isLoading={false}
        onPageChange={() => undefined}
      />,
    );
    expect(html).toBe("");
  });
});

describe("ConfirmDialog", () => {
  it("renders nothing when closed", () => {
    const html = renderToStaticMarkup(
      <ConfirmDialog
        open={false}
        title="Archive product?"
        description="This cannot be undone."
        confirmLabel="Archive product"
        busyLabel="Archiving..."
        onConfirm={() => undefined}
        onCancel={() => undefined}
      />,
    );
    expect(html).toBe("");
  });

  it("renders accessible confirmation content and busy labels", () => {
    const html = renderToStaticMarkup(
      <ConfirmDialog
        open
        title={'Archive "Pro Creator Bundle"?'}
        description="Archived products cannot be edited."
        confirmLabel="Archive product"
        busyLabel="Archiving..."
        isBusy
        onConfirm={() => undefined}
        onCancel={() => undefined}
      />,
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain("Archive &quot;Pro Creator Bundle&quot;?");
    expect(html).toContain("Archiving...");
    expect(html).toContain("Cancel");
  });
});

describe("ProductForm", () => {
  it("renders all required create fields and category options without seller-controlled fields", () => {
    const html = renderToStaticMarkup(
      <ProductForm
        apiBaseUrl="http://api.test"
        mode="create"
        categories={[category]}
        onSaved={() => undefined}
        onNotify={() => undefined}
      />,
    );

    for (const label of [
      "Product Name",
      "Category",
      "Short Description",
      "Full Description",
      "Thumbnail Image",
      "Preview Images",
      "Original File Name",
      "MIME Type",
      "File Size",
      "File Type",
      "Regular Price",
      "Discount Price",
      "Add a tag",
    ]) {
      expect(html).toContain(label);
    }

    expect(html).toContain("Templates");
    expect(html).toContain("Product images are uploaded securely");
    expect(html).toContain("Digital file uploads are not connected yet");
    expect(html).not.toContain("Uploads are not connected yet");
    expect(html).toContain('id="productThumbnailFile"');
    expect(html).toContain('id="productPreviewImages"');
    expect(html).toContain('accept="image/jpeg,image/png,image/webp"');
    expect(html).toContain('type="file"');
    expect(html).not.toContain('id="productThumbnailUrl"');
    expect(html).toContain("Create product");
    expect(html).toContain("server-controlled");
    expect(html).not.toContain('name="sellerId"');
    expect(html).not.toContain('name="status"');
    expect(html).not.toContain("Upload file");
    expect(html).not.toContain(">Upload<");
  });

  it("prefills edit form values and previews from the loaded product", () => {
    const html = renderToStaticMarkup(
      <ProductForm
        apiBaseUrl="http://api.test"
        mode="edit"
        categories={[category]}
        initialProduct={product}
        onSaved={() => undefined}
        onNotify={() => undefined}
      />,
    );

    expect(html).toContain('value="Pro Creator Bundle"');
    expect(html).toContain('src="https://example.com/thumb.png"');
    expect(html).toContain('src="https://example.com/preview-1.png"');
    expect(html).toContain("Thumbnail ready");
    expect(html).toContain("Replace preview image 1");
    expect(html).toContain("Remove");
    expect(html).toContain('value="bundle.zip"');
    expect(html).toContain('value="application/zip"');
    expect(html).toContain('value="2048"');
    expect(html).toContain('value="ZIP archive"');
    expect(html).toContain('value="29"');
    expect(html).toContain('value="19"');
    expect(html).toContain("Important updates may return this product to Pending Review");
    expect(html).toContain("Save changes");
  });

  it("shows the development digital file placeholder notice only in development mode", () => {
    vi.stubEnv("NODE_ENV", "development");
    const developmentHtml = renderToStaticMarkup(
      <ProductForm
        apiBaseUrl="http://api.test"
        mode="create"
        categories={[category]}
        onSaved={() => undefined}
        onNotify={() => undefined}
      />,
    );
    expect(developmentHtml).toContain(
      "Development mode: placeholder storage metadata will be generated for the digital file fields",
    );
    expect(developmentHtml).toContain("Product images are uploaded securely");

    vi.stubEnv("NODE_ENV", "production");
    const productionHtml = renderToStaticMarkup(
      <ProductForm
        apiBaseUrl="http://api.test"
        mode="create"
        categories={[category]}
        onSaved={() => undefined}
        onNotify={() => undefined}
      />,
    );
    expect(productionHtml).not.toContain("Development mode: placeholder storage metadata");
    expect(productionHtml).toContain("secure private digital file storage is not implemented yet");
    expect(productionHtml).toContain("Product images are uploaded securely");
  });
});

describe("ImageUploadStatus", () => {
  it("renders the upload loading state", () => {
    const html = renderToStaticMarkup(
      <ImageUploadStatus isUploading uploadingLabel="Uploading thumbnail..." error={null} />,
    );

    expect(html).toContain('role="status"');
    expect(html).toContain("Uploading thumbnail...");
    expect(html).not.toContain('role="alert"');
  });

  it("renders upload error messages", () => {
    const html = renderToStaticMarkup(
      <ImageUploadStatus
        isUploading={false}
        uploadingLabel="Uploading thumbnail..."
        error="Only JPEG, PNG, and WebP images are supported."
      />,
    );

    expect(html).toContain('role="alert"');
    expect(html).toContain("Only JPEG, PNG, and WebP images are supported.");
    expect(html).not.toContain('role="status"');
  });
});
