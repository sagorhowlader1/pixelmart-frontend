"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import {
  categoryCreateSchema,
  categoryUpdateSchema,
  DEFAULT_USER_ROLE,
  isUserRole,
  toCategorySlug,
  type CategoryView,
} from "@pixelmart/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import {
  createCategory,
  deactivateCategory,
  friendlyCategoryError,
  listAdminCategories,
  updateCategory,
} from "@/lib/categories-api";

interface CategoryManagementProps {
  apiBaseUrl: string;
}

type FieldErrors = Partial<Record<"name" | "slug" | "description" | "general", string>>;
type Toast = { id: number; type: "success" | "error"; message: string };

function readIssues(error: unknown): Array<{ path?: Array<string | number>; message?: string }> {
  if (
    typeof error !== "object" ||
    error === null ||
    !("issues" in error) ||
    !Array.isArray(error.issues)
  ) {
    return [];
  }

  return error.issues as Array<{ path?: Array<string | number>; message?: string }>;
}

function validationErrors(error: unknown): FieldErrors {
  const errors: FieldErrors = {};

  for (const issue of readIssues(error)) {
    const field = String(issue.path?.[0] ?? "general");
    if (field === "name" || field === "slug" || field === "description") {
      errors[field] = issue.message ?? "Invalid value.";
    } else {
      errors.general = issue.message ?? "Check the form and try again.";
    }
  }

  return errors;
}

function sortCategories(items: CategoryView[]): CategoryView[] {
  return [...items].sort((left, right) => left.name.localeCompare(right.name));
}

export function CategoryManagement({ apiBaseUrl }: CategoryManagementProps): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [categories, setCategories] = useState<CategoryView[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<FieldErrors>({});
  const [toast, setToast] = useState<Toast | null>(null);

  const role = session
    ? isUserRole(session.user.role)
      ? session.user.role
      : DEFAULT_USER_ROLE
    : null;

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!session) {
      router.replace(`/login?callbackUrl=${encodeURIComponent("/admin/categories")}`);
      return;
    }

    if (role !== "admin") {
      router.replace("/unauthorized");
    }
  }, [isPending, session, role, router]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((type: Toast["type"], message: string): void => {
    setToast({ id: Date.now(), type, message });
  }, []);

  const resetForm = useCallback((): void => {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setSlugTouched(false);
    setFormErrors({});
  }, []);

  const load = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setLoadError(null);

    try {
      const result = await listAdminCategories(apiBaseUrl);
      setCategories(sortCategories(result.categories));
    } catch (error) {
      setLoadError(friendlyCategoryError(error));
    } finally {
      setIsLoading(false);
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    if (isPending || role !== "admin") {
      return;
    }

    void load();
  }, [isPending, role, load]);

  function startEdit(category: CategoryView): void {
    setEditingId(category.id);
    setName(category.name);
    setSlug(category.slug);
    setDescription(category.description);
    setSlugTouched(true);
    setFormErrors({});
  }

  function handleNameChange(value: string): void {
    setName(value);
    if (!slugTouched) {
      setSlug(toCategorySlug(value));
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFormErrors({});

    const editing = categories.find((category) => category.id === editingId) ?? null;
    const fields = { name, slug, description };

    if (editing) {
      const parsed = categoryUpdateSchema.safeParse({ ...fields, active: editing.active });
      if (!parsed.success) {
        setFormErrors(validationErrors(parsed.error));
        showToast("error", "Check the highlighted fields.");
        return;
      }

      setIsSaving(true);
      try {
        const result = await updateCategory(apiBaseUrl, editing.id, parsed.data);
        setCategories((current) =>
          sortCategories(
            current.map((category) => (category.id === editing.id ? result.category : category)),
          ),
        );
        resetForm();
        showToast("success", "Category updated.");
      } catch (error) {
        setFormErrors({ general: friendlyCategoryError(error) });
        showToast("error", friendlyCategoryError(error));
      } finally {
        setIsSaving(false);
      }
      return;
    }

    const parsed = categoryCreateSchema.safeParse(fields);
    if (!parsed.success) {
      setFormErrors(validationErrors(parsed.error));
      showToast("error", "Check the highlighted fields.");
      return;
    }

    setIsSaving(true);
    try {
      const result = await createCategory(apiBaseUrl, parsed.data);
      setCategories((current) => sortCategories([...current, result.category]));
      resetForm();
      showToast("success", "Category created.");
    } catch (error) {
      setFormErrors({ general: friendlyCategoryError(error) });
      showToast("error", friendlyCategoryError(error));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeactivate(category: CategoryView): Promise<void> {
    const confirmed = window.confirm(
      `Deactivate "${category.name}"? It will no longer be available in the catalogue.`,
    );
    if (!confirmed) {
      return;
    }

    setBusyId(category.id);
    try {
      const result = await deactivateCategory(apiBaseUrl, category.id);
      setCategories((current) =>
        current.map((item) => (item.id === category.id ? result.category : item)),
      );
      showToast("success", "Category deactivated.");
    } catch (error) {
      showToast("error", friendlyCategoryError(error));
    } finally {
      setBusyId(null);
    }
  }

  async function handleReactivate(category: CategoryView): Promise<void> {
    setBusyId(category.id);
    try {
      const result = await updateCategory(apiBaseUrl, category.id, { active: true });
      setCategories((current) =>
        current.map((item) => (item.id === category.id ? result.category : item)),
      );
      showToast("success", "Category reactivated.");
    } catch (error) {
      showToast("error", friendlyCategoryError(error));
    } finally {
      setBusyId(null);
    }
  }

  if (isPending || role !== "admin") {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6" role="status" aria-live="polite">
        <div className="h-64 animate-pulse rounded-lg border bg-muted/50" />
        <p className="mt-4 text-center text-sm text-muted-foreground">Checking your session...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
      <div className="mb-8 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
          Admin catalogue
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Categories</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Create and organize product categories. Categories referenced by products cannot be
          deactivated.
        </p>
      </div>

      {loadError ? (
        <p
          role="alert"
          className="mb-6 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {loadError}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Card className="h-fit">
          <CardHeader className="border-b">
            <CardTitle className="text-xl">
              {editingId ? "Edit category" : "Create category"}
            </CardTitle>
            <CardDescription>
              Names and slugs are unique. Leave the slug blank to derive it from the name.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
              <div className="space-y-2">
                <label htmlFor="categoryName" className="text-sm font-medium">
                  Name
                </label>
                <Input
                  id="categoryName"
                  value={name}
                  onChange={(event) => handleNameChange(event.target.value)}
                  placeholder="Digital art"
                  autoComplete="off"
                  aria-invalid={Boolean(formErrors.name)}
                  disabled={isSaving}
                />
                {formErrors.name ? (
                  <p className="text-xs text-destructive">{formErrors.name}</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label htmlFor="categorySlug" className="text-sm font-medium">
                  Slug
                </label>
                <Input
                  id="categorySlug"
                  value={slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setSlug(event.target.value);
                  }}
                  placeholder="digital-art"
                  autoComplete="off"
                  aria-invalid={Boolean(formErrors.slug)}
                  disabled={isSaving}
                />
                {formErrors.slug ? (
                  <p className="text-xs text-destructive">{formErrors.slug}</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label htmlFor="categoryDescription" className="text-sm font-medium">
                  Description <span className="text-muted-foreground">(optional)</span>
                </label>
                <textarea
                  id="categoryDescription"
                  rows={3}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
                  placeholder="Short catalogue description"
                  aria-invalid={Boolean(formErrors.description)}
                  disabled={isSaving}
                />
                {formErrors.description ? (
                  <p className="text-xs text-destructive">{formErrors.description}</p>
                ) : null}
              </div>

              {formErrors.general ? (
                <p role="alert" className="text-sm text-destructive">
                  {formErrors.general}
                </p>
              ) : null}

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? "Saving..." : editingId ? "Save changes" : "Create category"}
                </Button>
                {editingId ? (
                  <Button type="button" variant="outline" onClick={resetForm} disabled={isSaving}>
                    Cancel
                  </Button>
                ) : null}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-xl">All categories</CardTitle>
                <CardDescription>Active and inactive categories.</CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void load()}
                disabled={isLoading}
              >
                {isLoading ? "Refreshing..." : "Refresh"}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {isLoading ? (
              <div
                role="status"
                aria-live="polite"
                className="h-48 animate-pulse rounded-lg border bg-muted/50"
              />
            ) : categories.length === 0 ? (
              <div className="rounded-lg border border-dashed p-8 text-center">
                <p className="text-sm font-semibold">No categories yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Create the first category using the form.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {categories.map((category) => (
                  <div
                    key={category.id}
                    className="flex flex-col gap-4 rounded-md border p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold">{category.name}</p>
                        <Badge
                          className={
                            category.active
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
                              : "border-slate-400/30 bg-slate-400/10 text-slate-600"
                          }
                        >
                          {category.active ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        /{category.slug}
                        {category.description ? ` · ${category.description}` : ""}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {category.productCount} product(s)
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => startEdit(category)}
                      >
                        Edit
                      </Button>
                      {category.active ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => void handleDeactivate(category)}
                          disabled={busyId === category.id || category.productCount > 0}
                          title={
                            category.productCount > 0
                              ? "Categories with products cannot be deactivated"
                              : "Deactivate category"
                          }
                        >
                          {busyId === category.id ? "Working..." : "Deactivate"}
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void handleReactivate(category)}
                          disabled={busyId === category.id}
                        >
                          {busyId === category.id ? "Working..." : "Reactivate"}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {toast ? (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className="fixed bottom-6 right-6 z-50 flex max-w-sm items-start gap-3 rounded-md border bg-card p-4 text-sm shadow-lg"
        >
          <span className={toast.type === "error" ? "text-destructive" : "text-emerald-700"}>
            {toast.message}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-auto text-muted-foreground transition hover:text-foreground"
          >
            ×
          </button>
        </div>
      ) : null}
    </div>
  );
}
