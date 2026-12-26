import { Suspense } from "react";
import { CustomerOrderDetailView } from "@/components/dashboard/customer/order-detail-view";
import { HomepageLoadingState } from "@/components/home/homepage-loading-state";

async function OrderDetailContent({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  return <CustomerOrderDetailView orderNumber={orderNumber} />;
}

export default function CustomerOrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  return (
    <Suspense fallback={<HomepageLoadingState />}>
      <OrderDetailContent params={params} />
    </Suspense>
  );
}
