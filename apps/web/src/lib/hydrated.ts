import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/** Falso até o JavaScript assumir a página. */
export const useHydrated = () =>
  useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
