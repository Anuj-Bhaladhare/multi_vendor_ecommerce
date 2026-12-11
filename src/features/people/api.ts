/** Customer accounts boundary (admin). In-memory in preview mode. */
import { CUSTOMERS } from "./mock";
import type { CustomerStatus } from "./types";

export async function setCustomerStatus(id: string, status: CustomerStatus): Promise<boolean> {
  const c = CUSTOMERS.find((x) => x.id === id);
  if (!c) return false;
  c.status = status;
  return true;
}

/** Removes the account; past orders stay on record for sellers and Stripe refunds. */
export async function deleteCustomer(id: string): Promise<boolean> {
  const i = CUSTOMERS.findIndex((x) => x.id === id);
  if (i < 0) return false;
  CUSTOMERS.splice(i, 1);
  return true;
}
