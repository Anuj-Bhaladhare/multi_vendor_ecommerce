import { PageHeader } from "@/components/data/PageHeader";
import { AddVendorForm } from "@/features/vendors/components/AddVendorForm";

export const metadata = { title: "Add new vendor · Admin" };

// Access: the admin layout checks the role; addVendorAction re-checks on the server.
export default function AdminAddVendorPage() {
  return (
    <>
      <PageHeader title="Add new vendor" description="Create a seller account and shop. Vendors you add here are approved straight away." />
      <AddVendorForm />
    </>
  );
}
