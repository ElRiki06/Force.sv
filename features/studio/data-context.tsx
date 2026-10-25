"use client";
import { createContext, use, useCallback, useMemo, useState } from "react";
const DataContext = createContext({ revision: 0, invalidate: () => {} });
// Only mounted inside an authorized session. No order data or tokens are cached here.
export function StudioDataProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [revision, setRevision] = useState(0);
  const invalidate = useCallback(() => setRevision((value) => value + 1), []);
  const value = useMemo(
    () => ({ revision, invalidate }),
    [revision, invalidate],
  );
  return <DataContext value={value}>{children}</DataContext>;
}
export const useStudioData = () => use(DataContext);
