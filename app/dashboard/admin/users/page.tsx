import type { Metadata } from "next";

import { AdminUsersView } from "@/components/dashboard/admin-users-view";
import { getWebApiBaseUrl } from "@/lib/env.browser";

export const metadata: Metadata = {
  title: "User management",
  description: "Manage PixelMart user roles and account status.",
};

export default function AdminUsersPage(): React.JSX.Element {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="mb-2 text-3xl font-bold">User management</h1>
      <p className="mb-6 text-muted-foreground">
        Search users, review their roles and account status, and manage access.
      </p>
      <AdminUsersView apiBaseUrl={getWebApiBaseUrl()} />
    </div>
  );
}