"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import {
  CART_MAX_QUANTITY_PER_ITEM,
  CART_MIN_QUANTITY,
  CART_QUANTITY_STEP,
  type CartItemView,
  type CartProductSummary,
  type CartView,
} from "@pixelmart/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  canDecrementCartQuantity,
  canIncrementCartQuantity,
  cartItemCountLabel,
  parseCartQuantityInput,
} from "@/lib/cart";
import { formatProductPrice } from "@/lib/product-list";

export type CartItemPendingAction = "update" | "remove";

export interface CartContentProps {
  cart: CartView | null;
  isLoading: boolean;
  error: string | null;
  actionError: string | null;
  pendingItems: Record<string, CartItemPendingAction>;
  isClearing: boolean;
  onRetry: () => void;
  onRemoveItem: (productId: string) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onClearCart: () => void;
}

function CartThumbnail({ product }: { product: CartProductSummary }): React.JSX.Element {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(product.thumbnail.url) && !failed;

  return (
    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-md bg-muted/40 sm:h-24 sm:w-24">
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- public product images can use hosts such as ImgBB.
        <img
          src={product.thumbnail.url}
          alt={product.thumbnail.alt?.trim() || `${product.name} thumbnail`}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <span
          className="flex h-full w-full items-center justify-center text-2xl font-semibold text-muted-foreground"
          aria-label={`${product.name} thumbnail placeholder`}
        >
          {product.name.trim().charAt(0).toUpperCase() || "P"}
        </span>
      )}
    </div>
  );
}

interface CartQuantityControlProps {
  productId: string;
  productName: string;
  quantity: number;
  pendingAction: CartItemPendingAction | undefined;
  onUpdateQuantity: (productId: string, quantity: number) => void;
}

function CartQuantityControl({
  productId,
  productName,
  quantity,
  pendingAction,
  onUpdateQuantity,
}: CartQuantityControlProps): React.JSX.Element {
  const [draft, setDraft] = useState(String(quantity));
  const [inputError, setInputError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(String(quantity));
    setInputError(null);
  }, [quantity]);

  const isPending = pendingAction !== undefined;
  const inputId = `cart-quantity-${productId}`;
  const canDecrement = !isPending && canDecrementCartQuantity(quantity);
  const canIncrement = !isPending && canIncrementCartQuantity(quantity);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (isPending) {
      return;
    }

    const parsed = parseCartQuantityInput(draft);
    if (parsed.error !== null || parsed.quantity === null) {
      setInputError(parsed.error ?? "Enter a valid quantity.");
      return;
    }

    setInputError(null);
    if (parsed.quantity === quantity) {
      setDraft(String(quantity));
      return;
    }

    onUpdateQuantity(productId, parsed.quantity);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
      <label htmlFor={inputId} className="text-xs font-medium text-muted-foreground">
        Quantity
      </label>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-8 w-8"
          aria-label={`Decrease quantity for ${productName}`}
          disabled={!canDecrement}
          onClick={() => onUpdateQuantity(productId, quantity - 1)}
        >
          −
        </Button>
        <input
          id={inputId}
          type="number"
          inputMode="numeric"
          min={CART_MIN_QUANTITY}
          max={CART_MAX_QUANTITY_PER_ITEM}
          step={CART_QUANTITY_STEP}
          value={draft}
          disabled={isPending}
          onChange={(event) => setDraft(event.target.value)}
          className="h-8 w-16 rounded-md border border-input bg-background px-2 text-center text-sm text-foreground shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-8 w-8"
          aria-label={`Increase quantity for ${productName}`}
          disabled={!canIncrement}
          onClick={() => onUpdateQuantity(productId, quantity + 1)}
        >
          +
        </Button>
      </div>
      <Button
        type="submit"
        variant="outline"
        size="sm"
        disabled={isPending || draft === String(quantity)}
      >
        Update
      </Button>
      {pendingAction === "update" ? (
        <span role="status" className="text-xs text-muted-foreground">
          Updating…
        </span>
      ) : null}
      {inputError ? (
        <p role="alert" className="w-full text-xs font-medium text-destructive">
          {inputError}
        </p>
      ) : null}
    </form>
  );
}

interface CartItemRowProps {
  item: CartItemView;
  pendingAction: CartItemPendingAction | undefined;
  onRemoveItem: (productId: string) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
}

function CartItemRow({
  item,
  pendingAction,
  onRemoveItem,
  onUpdateQuantity,
}: CartItemRowProps): React.JSX.Element {
  const isPending = pendingAction !== undefined;

  if (
    !item.available ||
    item.product === null ||
    item.unitPrice === null ||
    item.lineTotal === null
  ) {
    return (
      <motion.li
        layout
        exit={{ opacity: 0, y: -8, transition: { duration: 0.18 } }}
        data-product-id={item.productId}
      >
        <Card className="border-amber-500/30">
          <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div
                className="flex h-20 w-20 shrink-0 items-center justify-center rounded-md bg-muted text-2xl font-semibold text-muted-foreground sm:h-24 sm:w-24"
                aria-hidden="true"
              >
                !
              </div>
              <div className="min-w-0 space-y-1.5">
                <Badge className="border-amber-500/30 bg-amber-500/10 text-amber-900">
                  Unavailable
                </Badge>
                <p className="text-sm font-semibold">This product is no longer available.</p>
                <p className="text-sm text-muted-foreground">
                  Quantity in cart: {item.quantity}. This item isn&apos;t included in your subtotal.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onRemoveItem(item.productId)}
              disabled={isPending}
              aria-label="Remove unavailable item from cart"
            >
              {pendingAction === "remove" ? "Removing…" : "Remove"}
            </Button>
          </CardContent>
        </Card>
      </motion.li>
    );
  }

  const product = item.product;

  return (
    <motion.li
      layout
      exit={{ opacity: 0, y: -8, transition: { duration: 0.18 } }}
      data-product-id={item.productId}
    >
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 gap-4">
            <CartThumbnail product={product} />
            <div className="min-w-0 space-y-1.5">
              <h2 className="break-words text-base font-semibold leading-snug">{product.name}</h2>
              <p className="text-xs font-medium text-muted-foreground">{product.fileType}</p>
              <p className="text-sm">
                {product.discountPrice !== null &&
                product.discountPrice !== undefined &&
                product.discountPrice > 0 &&
                product.discountPrice < product.regularPrice ? (
                  <>
                    <span className="font-semibold text-emerald-700">
                      {formatProductPrice(item.unitPrice)}
                    </span>{" "}
                    <span className="text-muted-foreground line-through">
                      {formatProductPrice(product.regularPrice)}
                    </span>
                  </>
                ) : (
                  <span className="font-semibold">{formatProductPrice(item.unitPrice)}</span>
                )}
                <span className="text-muted-foreground"> each</span>
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:items-end">
            <CartQuantityControl
              productId={item.productId}
              productName={product.name}
              quantity={item.quantity}
              pendingAction={pendingAction}
              onUpdateQuantity={onUpdateQuantity}
            />
            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <p className="text-sm">
                <span className="text-muted-foreground">Subtotal </span>
                <span className="font-semibold">{formatProductPrice(item.lineTotal)}</span>
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onRemoveItem(item.productId)}
                disabled={isPending}
                aria-label={`Remove ${product.name} from cart`}
              >
                {pendingAction === "remove" ? "Removing…" : "Remove"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.li>
  );
}

export function CartContent({
  cart,
  isLoading,
  error,
  actionError,
  pendingItems,
  isClearing,
  onRetry,
  onRemoveItem,
  onUpdateQuantity,
  onClearCart,
}: CartContentProps): React.JSX.Element {
  if (isLoading) {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-4">
            {Array.from({ length: 2 }, (_, index) => (
              <div key={index} className="rounded-lg border bg-card p-4">
                <div className="flex gap-4">
                  <div className="h-20 w-20 animate-pulse rounded-md bg-muted sm:h-24 sm:w-24" />
                  <div className="flex-1 space-y-3">
                    <div className="h-5 w-1/2 animate-pulse rounded bg-muted" />
                    <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
                    <div className="h-8 w-40 animate-pulse rounded bg-muted" />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="h-48 animate-pulse rounded-lg border bg-card" />
        </div>
        <p className="text-center text-sm text-muted-foreground">Loading your cart...</p>
      </div>
    );
  }

  if (error || !cart) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p role="alert" className="text-sm font-semibold text-destructive">
              We couldn&apos;t load your cart.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {error ?? "Your cart could not be loaded. Try again."}
            </p>
          </div>
          <Button type="button" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (cart.items.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 4h2l2.4 10.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L21 8H6"
              />
              <circle cx="10" cy="20" r="1.4" />
              <circle cx="17" cy="20" r="1.4" />
            </svg>
          </div>
          <h2 className="mt-4 text-lg font-semibold">Your cart is empty</h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Browse the catalog to discover digital products from PixelMart creators and add them to
            your cart.
          </p>
          <div className="mt-5">
            <Button asChild>
              <Link href="/explore">Browse products</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const hasPendingItemActions = Object.keys(pendingItems).length > 0;

  return (
    <div className="space-y-4">
      {actionError ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm font-medium text-destructive"
        >
          {actionError}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          {cart.hasUnavailableItems ? (
            <div
              role="status"
              className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-900"
            >
              Some items in your cart are no longer available. They are excluded from your subtotal
              — remove them to keep your cart up to date.
            </div>
          ) : null}

          <ul className="space-y-4" aria-label="Cart items">
            <AnimatePresence initial={false}>
              {cart.items.map((item) => (
                <CartItemRow
                  key={item.productId}
                  item={item}
                  pendingAction={pendingItems[item.productId]}
                  onRemoveItem={onRemoveItem}
                  onUpdateQuantity={onUpdateQuantity}
                />
              ))}
            </AnimatePresence>
          </ul>
        </div>

        <aside aria-label="Order summary" className="lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle>Order summary</CardTitle>
              <CardDescription>
                Prices and availability are confirmed by PixelMart when your cart loads.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Items</span>
                <span className="font-medium">{cartItemCountLabel(cart.itemCount)}</span>
              </div>
              <div className="flex items-center justify-between border-t pt-3 text-base font-semibold">
                <span>Subtotal</span>
                <span>
                  {formatProductPrice(cart.total ?? cart.subtotal, cart.currency ?? "BDT")}
                </span>
              </div>
              {cart.hasUnavailableItems ? (
                <p className="text-xs text-amber-800">The subtotal excludes unavailable items.</p>
              ) : null}
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={onClearCart}
                disabled={isClearing || hasPendingItemActions}
              >
                {isClearing ? "Clearing cart…" : "Clear cart"}
              </Button>
              {cart.hasUnavailableItems || hasPendingItemActions || isClearing ? (
                <Button type="button" className="w-full" disabled>
                  Proceed to checkout
                </Button>
              ) : (
                <Button asChild className="w-full">
                  <Link href="/checkout">Proceed to checkout</Link>
                </Button>
              )}
              <p className="text-xs text-muted-foreground">
                {cart.hasUnavailableItems
                  ? "Remove unavailable items from your cart to check out. Orders are created as pending payment, then paid securely with Stripe."
                  : "Orders are created as pending payment, then paid securely with Stripe."}
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
