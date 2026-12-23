"use client";

import { useCallback, useEffect, useState } from "react";

import type { AdminUserListResult, AdminUserSummary, UserRole } from "@pixelmart/shared";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  friendlyUsersError,
  listUsers,
  changeUserRole,
  setUserBlocked,
} from "@/lib/users-api";

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  seller: "Seller",
  buyer: "Buyer",
};

const ROLE_OPTIONS: UserRole[] = ["buyer", "seller", "admin"];

interface AdminUsersViewProps {
  apiBaseUrl: string;
}

export function AdminUsersView({ apiBaseUrl }: AdminUsersViewProps): React.JSX.Element {
  const [result, setResult] = useState<AdminUserListResult | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<
    { kind: "role"; userId: string; role: UserRole } | { kind: "blocked"; userId: string; blocked: boolean } | null
  >(null);
  const [isActing, setIsActing] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setResult(await listUsers(apiBaseUrl, { page, pageSize, search }));
    } catch (caught) {
      setError(friendlyUsersError(caught));
    } finally {
      setIsLoading(false);
    }
  }, [apiBaseUrl, page, pageSize, search]);

  useEffect(() => {
    void load();
  }, [load]);

  async function confirmAction(): Promise<void> {
    if (!pendingUserId || !pendingAction) {
      return;
    }

    setIsActing(true);
    setError(null);
    setSuccess(null);
    try {
      if (pendingAction.kind === "role") {
        await changeUserRole(apiBaseUrl, pendingUserId, pendingAction.role);
        setSuccess("User role updated.");
      } else {
        await setUserBlocked(apiBaseUrl, pendingUserId, pendingAction.blocked);
        setSuccess(pendingAction.blocked ? "User blocked." : "User unblocked.");
      }
      setPendingAction(null);
      setPendingUserId(null);
      await load();
    } catch (caught) {
      setError(friendlyUsersError(caught));
      setPendingAction(null);
      setPendingUserId(null);
    } finally {
      setIsActing(false);
    }
  }

  function requestRoleChange(user: AdminUserSummary, role: UserRole): void {
    if (user.role === role) {
      return;
    }
    setPendingAction({ kind: "role", userId: user.id, role });
    setPendingUserId(user.id);
  }

  function requestBlockedToggle(user: AdminUserSummary): void {
    setPendingAction({ kind: "blocked", userId: user.id, blocked: !user.blocked });
    setPendingUserId(user.id);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Users</CardTitle>
        <CardDescription>
          Search, review roles and account status, and change roles or block/unblock accounts.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="user-search"
              className="mb-1 block text-sm font-medium"
            >
              Search by name or email
            </label>
            <input
              id="user-search"
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="e.g. ava@example.com"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="user-page-size" className="text-sm font-medium">
              Per page
            </label>
            <select
              id="user-page-size"
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {[10, 20, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {error}
          </div>
        ) : null}

        {success ? (
          <div
            role="status"
            className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700"
          >
            {success}
          </div>
        ) : null}

        {isLoading ? (
          <div role="status" aria-live="polite" className="space-y-2">
            <div className="h-12 animate-pulse rounded-md bg-muted/50" />
            <div className="h-12 animate-pulse rounded-md bg-muted/50" />
            <div className="h-12 animate-pulse rounded-md bg-muted/50" />
            <p className="text-sm text-muted-foreground">Loading users...</p>
          </div>
        ) : result && result.users.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Email</th>
                  <th className="px-3 py-2 font-medium">Role</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Registered</th>
                  <th className="px-3 py-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {result.users.map((user) => (
                  <tr key={user.id} className="border-b">
                    <td className="px-3 py-2">{user.name}</td>
                    <td className="px-3 py-2">{user.email}</td>
                    <td className="px-3 py-2">
                      <select
                        aria-label={`Role for ${user.name}`}
                        value={user.role}
                        disabled={isActing || pendingUserId === user.id}
                        onChange={(event) =>
                          requestRoleChange(user, event.target.value as UserRole)
                        }
                        className="rounded-md border border-input bg-background px-2 py-1 text-sm"
                      >
                        {ROLE_OPTIONS.map((role) => (
                          <option key={role} value={role}>
                            {ROLE_LABELS[role]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      {user.blocked ? (
                        <span className="text-destructive">Blocked</span>
                      ) : (
                        <span className="text-emerald-700">Active</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {user.createdAt
                        ? new Date(user.createdAt).toLocaleDateString()
                        : "—"}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant={user.blocked ? "default" : "outline"}
                        disabled={isActing || pendingUserId === user.id}
                        onClick={() => requestBlockedToggle(user)}
                      >
                        {user.blocked ? "Unblock" : "Block"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p role="status" className="text-sm text-muted-foreground">
            No users found.
          </p>
        )}

        {result ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Page {result.pagination.page} of {result.pagination.totalPages || 1} ·{" "}
              {result.pagination.total} user{result.pagination.total === 1 ? "" : "s"}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isLoading || !result.pagination.hasPreviousPage}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isLoading || !result.pagination.hasNextPage}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>

      {pendingAction && pendingUserId ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-user-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-md rounded-lg border bg-card p-5 shadow-lg">
            <h2 id="admin-user-confirm-title" className="text-lg font-semibold">
              Confirm action
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {pendingAction.kind === "role"
                ? `Change this user's role to ${ROLE_LABELS[pendingAction.role]}?`
                : pendingAction.blocked
                  ? "Block this user's account? They will not be able to sign in or use the platform."
                  : "Unblock this user's account?"}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isActing}
                onClick={() => {
                  setPendingAction(null);
                  setPendingUserId(null);
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant={pendingAction.kind === "blocked" && pendingAction.blocked ? "destructive" : "default"}
                disabled={isActing}
                onClick={() => void confirmAction()}
              >
                {isActing ? "Working..." : "Confirm"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </Card>
  );
}