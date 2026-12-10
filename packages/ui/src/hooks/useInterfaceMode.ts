import { useANetOneStoreWithDefault } from "@/store/StoreProvider.js";

export function useIsOfficeMode(): boolean {
  return useANetOneStoreWithDefault((state) => state.interfaceMode === "office", false);
}
