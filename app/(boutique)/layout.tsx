import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import "@/components/layout/navigation.css";
import { CustomerProvider } from "@/features/customer/customer-provider";

export default function BoutiqueLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CustomerProvider>
      <SiteHeader />
      {children}
      <SiteFooter />
    </CustomerProvider>
  );
}
