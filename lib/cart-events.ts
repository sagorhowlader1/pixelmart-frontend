export const CART_UPDATED_EVENT = "pixelmart:cart-updated";

/** Notifies mounted cart UI (such as the header count) that server cart data changed. */
export function notifyCartUpdated(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new Event(CART_UPDATED_EVENT));
}

export function subscribeCartUpdated(listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  window.addEventListener(CART_UPDATED_EVENT, listener);
  return () => window.removeEventListener(CART_UPDATED_EVENT, listener);
}
