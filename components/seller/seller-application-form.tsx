"use client";

import { useState } from "react";

import {
  SELLER_APPLICATION_CATEGORIES,
  SELLER_APPLICATION_CATEGORY_LABELS,
  sellerApplicationCreateSchema,
  sellerApplicationUpdateSchema,
  type SellerApplicationCategory,
  type SellerApplicationView,
} from "@pixelmart/shared";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { friendlyApplicationError, submitApplication, updateApplication } from "@/lib/seller-applications-api";

interface SellerApplicationFormProps {
  apiBaseUrl: string;
  existing: SellerApplicationView | null;
  canEdit: boolean;
  onSaved: (application: SellerApplicationView, message: string) => void;
}

interface FormState {
  storeName: string;
  storeDescription: string;
  category: SellerApplicationCategory | "";
  contactEmail: string;
  contactPhone: string;
  storeUrl: string;
}

function initialState(existing: SellerApplicationView | null): FormState {
  if (!existing) {
    return {
      storeName: "",
      storeDescription: "",
      category: "",
      contactEmail: "",
      contactPhone: "",
      storeUrl: "",
    };
  }

  return {
    storeName: existing.storeName,
    storeDescription: existing.storeDescription,
    category: existing.category,
    contactEmail: existing.contactEmail,
    contactPhone: existing.contactPhone ?? "",
    storeUrl: existing.storeUrl ?? "",
  };
}

function errorMap(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const issue of issues) {
    const field = String(issue.path[0] ?? "");
    if (field && !errors[field]) {
      errors[field] = issue.message;
    }
  }

  return errors;
}

export function SellerApplicationForm({
  apiBaseUrl,
  existing,
  canEdit,
  onSaved,
}: SellerApplicationFormProps): React.JSX.Element {
  const [form, setForm] = useState<FormState>(() => initialState(existing));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]): void {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFormError(null);

    const schema = existing ? sellerApplicationUpdateSchema : sellerApplicationCreateSchema;
    const parsed = schema.safeParse({
      ...form,
      category: form.category || undefined,
    });

    if (!parsed.success) {
      setFieldErrors(errorMap(parsed.error.issues));
      return;
    }

    setFieldErrors({});
    setIsSaving(true);

    try {
      const response = existing
        ? await updateApplication(apiBaseUrl, existing.id, parsed.data)
        : await submitApplication(apiBaseUrl, parsed.data);

      onSaved(response.application, existing ? "Application resubmitted for review." : "Application submitted for review.");
    } catch (error) {
      setFormError(friendlyApplicationError(error));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle className="text-xl">{existing ? "Edit application" : "Store details"}</CardTitle>
        <CardDescription>
          These details are reviewed by an administrator. You cannot set your role or identity here.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="storeName" className="text-sm font-medium">
              Store name
            </label>
            <Input
              id="storeName"
              value={form.storeName}
              onChange={(event) => updateField("storeName", event.target.value)}
              disabled={isSaving || !canEdit}
              aria-invalid={Boolean(fieldErrors.storeName)}
              aria-describedby={fieldErrors.storeName ? "storeName-error" : undefined}
            />
            {fieldErrors.storeName ? (
              <p id="storeName-error" role="alert" className="text-xs text-destructive">
                {fieldErrors.storeName}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label htmlFor="storeDescription" className="text-sm font-medium">
              Store description
            </label>
            <textarea
              id="storeDescription"
              value={form.storeDescription}
              onChange={(event) => updateField("storeDescription", event.target.value)}
              disabled={isSaving || !canEdit}
              rows={5}
              aria-invalid={Boolean(fieldErrors.storeDescription)}
              aria-describedby={fieldErrors.storeDescription ? "storeDescription-error" : undefined}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-destructive"
              placeholder="Tell reviewers what you plan to sell and what makes your store distinct."
            />
            {fieldErrors.storeDescription ? (
              <p id="storeDescription-error" role="alert" className="text-xs text-destructive">
                {fieldErrors.storeDescription}
              </p>
            ) : null}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="category" className="text-sm font-medium">
                Store category
              </label>
              <select
                id="category"
                value={form.category}
                onChange={(event) => updateField("category", event.target.value as SellerApplicationCategory)}
                disabled={isSaving || !canEdit}
                aria-invalid={Boolean(fieldErrors.category)}
                aria-describedby={fieldErrors.category ? "category-error" : undefined}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-destructive"
              >
                <option value="">Choose a category</option>
                {SELLER_APPLICATION_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {SELLER_APPLICATION_CATEGORY_LABELS[category]}
                  </option>
                ))}
              </select>
              {fieldErrors.category ? (
                <p id="category-error" role="alert" className="text-xs text-destructive">
                  {fieldErrors.category}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label htmlFor="contactEmail" className="text-sm font-medium">
                Contact email
              </label>
              <Input
                id="contactEmail"
                type="email"
                value={form.contactEmail}
                onChange={(event) => updateField("contactEmail", event.target.value)}
                disabled={isSaving || !canEdit}
                aria-invalid={Boolean(fieldErrors.contactEmail)}
                aria-describedby={fieldErrors.contactEmail ? "contactEmail-error" : undefined}
              />
              {fieldErrors.contactEmail ? (
                <p id="contactEmail-error" role="alert" className="text-xs text-destructive">
                  {fieldErrors.contactEmail}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label htmlFor="contactPhone" className="text-sm font-medium">
                Contact phone <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Input
                id="contactPhone"
                value={form.contactPhone}
                onChange={(event) => updateField("contactPhone", event.target.value)}
                disabled={isSaving || !canEdit}
                aria-invalid={Boolean(fieldErrors.contactPhone)}
              />
              {fieldErrors.contactPhone ? (
                <p role="alert" className="text-xs text-destructive">
                  {fieldErrors.contactPhone}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label htmlFor="storeUrl" className="text-sm font-medium">
                Store or portfolio URL <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Input
                id="storeUrl"
                type="url"
                value={form.storeUrl}
                onChange={(event) => updateField("storeUrl", event.target.value)}
                disabled={isSaving || !canEdit}
                aria-invalid={Boolean(fieldErrors.storeUrl)}
              />
              {fieldErrors.storeUrl ? (
                <p role="alert" className="text-xs text-destructive">
                  {fieldErrors.storeUrl}
                </p>
              ) : null}
            </div>
          </div>

          {formError ? (
            <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              {formError}
            </p>
          ) : null}

          {canEdit ? (
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : existing ? "Resubmit application" : "Submit application"}
            </Button>
          ) : (
            <p className="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground">
              This application is locked while it is reviewed.
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
