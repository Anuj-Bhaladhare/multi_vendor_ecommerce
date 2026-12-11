export type CustomerStatus = "Active" | "Blocked";

export interface Address {
  id: string;
  label: "Home" | "Office" | "Other";
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  isDefaultShipping: boolean;
  isDefaultBilling: boolean;
}

export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  joinedAt: string;
  status: CustomerStatus;
  /** Derived from orders. */
  ordersCount: number;
  /** Cents, derived from orders. */
  totalSpent: number;
  /** Derived from orders. */
  lastOrderAt?: string;
}
