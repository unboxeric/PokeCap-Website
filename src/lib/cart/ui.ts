"use client";

import { useSyncExternalStore } from "react";

/** Open/closed state of the slide-over cart, shared by the header button and "Add to cart". */
let open = false;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

export const cartDrawer = {
  open() {
    if (!open) {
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
    if (next !== open) {
      open = next;
      emit();
    }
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
