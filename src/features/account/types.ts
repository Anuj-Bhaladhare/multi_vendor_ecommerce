export const ADDRESS_LABELS = ["Home", "Office", "Other"] as const;
export type AddressLabel = (typeof ADDRESS_LABELS)[number];

export interface SavedAddress {
  id: string;
  customerId: string;
  label: AddressLabel;
  name: string;
  phoneCode: string;
  phone: string;
  street: string;
  apt?: string;
  city: string;
  region: string;
  zip: string;
  country: string;
  note?: string;
  isDefault: boolean;
  /** Number of orders shipped here. */
  usedCount: number;
}

export const TICKET_TYPES = ["Website problem", "Order & delivery", "Refund & returns", "Payment & checkout", "Seller complaint", "Account & security"] as const;
export type TicketType = (typeof TICKET_TYPES)[number];
export const TICKET_PRIORITIES = ["Low", "Medium", "High", "Urgent"] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];
export type TicketStatus = "Open" | "In progress" | "Resolved" | "Closed";

export interface SupportTicket {
  id: string;
  customerId: string;
  subject: string;
  type: TicketType;
  priority: TicketPriority;
  status: TicketStatus;
  orderNumber?: number;
  seller?: string;
  createdAt: string;
  updatedAt: string;
  description: string;
  attachments: number;
  reply?: { from: string; at: string; text: string };
}

export interface AssistMessage {
  from: "me" | "assist";
  text: string;
  at: string;
}

export interface AssistThread {
  id: string;
  customerId: string;
  title: string;
  seller?: string;
  orderNumber?: number;
  subOrderId?: string;
  updatedAt: string;
  unread: boolean;
  messages: AssistMessage[];
}

export interface Profile {
  customerId: string;
  firstName: string;
  lastName: string;
  phoneCode: string;
  phone: string;
  email: string;
  emailVerified: boolean;
  memberSince: string;
}
