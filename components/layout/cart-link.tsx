"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { DEFAULT_USER_ROLE, isUserRole } from "@pixelmart/shared";

import { authClient } from "@/lib/auth-client";
import { cartItemCountLabel, formatCartBadgeCount } from "@/lib/cart";
import { getCart } from "@/lib/cart-api";
import { subscribeCartUpdated } from "@/lib/cart-events";

interface CartLinkProps {
  apiBaseUrl: string;
  mobile?: boolean;
  onNavigate?: () => void;
}

/** Buyer-only header link that keeps its item count in sync with cart mutations. */
export function CartLink({
  apiBaseUrl,
  mobile = false,
  onNavigate,
}: CartLinkProps): React.JSX.Element | null {
  const { data: session, isPending } = authClient.useSession();
  const [itemCount, setItemCount] = useState(0);

  const role = session
    ? isUserRole(session.user.role)
      ? session.user.role
      : DEFAULT_USER_ROLE
    : null;
  const isBuyer = role === "buyer";
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!userId || !isBuyer) {
      setItemCount(0);
      return;
    }

    let active = true;

    const loadCount = (): void => {
      getCart(apiBaseUrl)
        .then(({ cart }) => {
          if (active) {
            setItemCount(cart.itemCount);
          }
        })
        .catch(() => {
          // Keep the header quiet on failures; the cart page surfaces detailed errors.
        });
    };

    loadCount();
    const unsubscribe = subscribeCartUpdated(loadCount);

    return () => {
      active = false;
      unsubscribe();
    };
  }, [apiBaseUrl, isBuyer, userId]);

  if (isPending || !isBuyer) {
    return null;
  }

  const label = `Cart, ${cartItemCountLabel(itemCount)}`;

  return (
    <Link
      href="/cart"
      onClick={onNavigate}
      aria-label={label}
      className={
        mobile
          ? "inline-flex items-center gap-2 text-sm font-medium text-foreground"
          : "inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
      }
    >
      <span>Cart</span>
      {itemCount > 0 ? (
        <span
          aria-hidden="true"
          className="inline-flex min-w-5 items-center justify-center rounded-full bg-electric px-1.5 py-0.5 text-[11px] font-bold leading-none text-white"
        >
          {formatCartBadgeCount(itemCount)}
        </span>
      ) : null}
    </Link>
  );
}
