"use client";

import { useSyncExternalStore } from "react";

/** Open/closed state of the slide-over cart, shared by the header button and "Add to cart". */
let open = false;
/** What had keyboard focus when the cart opened, so focus can go back there when it closes. */
let opener: HTMLElement | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

function rememberOpener() {
  if (typeof document === "undefined") return;
  const active = document.activeElement;
  opener = active instanceof HTMLElement && active !== document.body ? active : null;
}

export const cartDrawer = {
  open() {
    if (!open) {
      rememberOpener();
      open = true;
      emit();
    }
  },
  close() {
    if (open) {
      open = false;
      emit();
    }
  },
  set(next: boolean) {
    if (next) cartDrawer.open();
    else cartDrawer.close();
  },
  /**
   * The element to focus after the cart closes: whatever opened it if that is
   * still on the page, otherwise the cart button in the header.
   */
  takeOpener(): HTMLElement | null {
    const element = opener;
    opener = null;
    if (element?.isConnected) return element;
    return typeof document === "undefined" ? null : document.querySelector<HTMLElement>("[data-cart-button]");
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot: () => open,
  getServerSnapshot: () => false,
};

export function useCartDrawer() {
  const isOpen = useSyncExternalStore(cartDrawer.subscribe, cartDrawer.getSnapshot, cartDrawer.getServerSnapshot);
  return { isOpen, open: cartDrawer.open, close: cartDrawer.close, setOpen: cartDrawer.set };
}
