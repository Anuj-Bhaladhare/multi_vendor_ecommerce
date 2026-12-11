import { LinkTabs } from "@/components/data/LinkTabs";

export function VendorAccountTabs({ active }: { active: "/vendor/profile" | "/vendor/password" }) {
  return <LinkTabs label="Account settings" active={active} tabs={[{ label: "Basic information", href: "/vendor/profile" }, { label: "Password", href: "/vendor/password" }]} />;
}
