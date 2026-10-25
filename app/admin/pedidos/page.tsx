import { Suspense } from "react";
import { StudioOrders } from "@/features/studio/orders";
import { StudioSkeleton } from "@/features/studio/ui";
export default function OrdersPage() {
  return (
    <Suspense fallback={<StudioSkeleton />}>
      <StudioOrders />
    </Suspense>
  );
}
