import { PageHeader } from "@/components/data/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { VendorAccountTabs } from "@/features/vendors/components/AccountTabs";
import { VendorPasswordForm } from "@/features/vendors/components/VendorPasswordForm";

export const metadata = { title: "Change password · Seller hub" };

export default function VendorPasswordPage() {
  return (
    <>
      <PageHeader title="Profile information" description="Keep your Seller Hub account secure. Payouts can’t be changed without this password." actions={<ButtonLink href="/vendor">Dashboard</ButtonLink>} />
      <VendorAccountTabs active="/vendor/password" />
      <VendorPasswordForm />
    </>
  );
}
