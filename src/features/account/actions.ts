"use server";

import { revalidatePath } from "next/cache";
import { requireCustomer } from "@/features/auth/session";
import { compact, email, phone, str, type FieldErrors } from "@/features/auth/validation";
import { listCustomerOrders } from "@/features/orders/api";
import { createTicket, deleteAddress, saveAddress, setDefaultAddress, setTicketStatus, updateProfile } from "./api";
import { ADDRESS_LABELS, TICKET_PRIORITIES, TICKET_TYPES, type AddressLabel, type TicketPriority, type TicketType } from "./types";

export interface ActionState<K extends string = string> {
  ok: boolean;
  errors?: FieldErrors<K>;
  formError?: string;
  message?: string;
  /** Changes on every successful submit so clients can react once. */
  stamp?: number;
}

type ProfileKeys = "firstName" | "lastName" | "phone" | "email" | "password" | "confirm";

export async function saveProfileAction(_prev: ActionState, fd: FormData): Promise<ActionState<ProfileKeys>> {
  const viewer = await requireCustomer();
  const pw = str(fd, "password");
  const errors = compact<ProfileKeys>({
    firstName: str(fd, "firstName").trim() ? undefined : "Enter your first name.",
    lastName: str(fd, "lastName").trim() ? undefined : "Enter your last name.",
    phone: phone(str(fd, "phone")),
    email: email(str(fd, "email")),
    password: pw && pw.length < 8 ? "Use at least 8 characters." : undefined,
    confirm: pw && str(fd, "confirm") !== pw ? "Passwords don’t match." : undefined,
  });
  if (Object.keys(errors).length) return { ok: false, errors };
  if (pw) return { ok: false, formError: "Passwords can’t be changed yet: no authentication backend is configured. Clear the password fields to save your other details." };
  const code = str(fd, "phoneCode") || "+1";
  await updateProfile(viewer.id, { firstName: str(fd, "firstName").trim(), lastName: str(fd, "lastName").trim(), phoneCode: code, phone: str(fd, "phone").trim(), email: str(fd, "email").trim() });
  revalidatePath("/account", "layout");
  return { ok: true, message: "Profile saved (preview data — resets when the server restarts).", stamp: Date.now() };
}

type AddressKeys = "label" | "name" | "phone" | "street" | "city" | "region" | "zip" | "country";

export async function saveAddressAction(_prev: ActionState, fd: FormData): Promise<ActionState<AddressKeys>> {
  const viewer = await requireCustomer();
  const label = str(fd, "label") as AddressLabel;
  const errors = compact<AddressKeys>({
    label: ADDRESS_LABELS.includes(label) ? undefined : "Choose a label.",
    name: str(fd, "name").trim().length >= 2 ? undefined : "Who should receive the package?",
    phone: phone(str(fd, "phone")),
    street: str(fd, "street").trim().length >= 3 ? undefined : "Enter the street and house number.",
    city: str(fd, "city").trim() ? undefined : "Enter a city.",
    region: str(fd, "region").trim() ? undefined : "Enter a state or region.",
    zip: /^[A-Za-z0-9 -]{3,10}$/.test(str(fd, "zip").trim()) ? undefined : "Enter a valid ZIP or postal code.",
    country: str(fd, "country") ? undefined : "Select a country.",
  });
  if (Object.keys(errors).length) return { ok: false, errors };
  const id = str(fd, "id") || undefined;
  const saved = await saveAddress(viewer.id, {
    label, name: str(fd, "name").trim(), phoneCode: str(fd, "phoneCode") || "+1", phone: str(fd, "phone").trim(), street: str(fd, "street").trim(), apt: str(fd, "apt").trim() || undefined,
    city: str(fd, "city").trim(), region: str(fd, "region").trim(), zip: str(fd, "zip").trim(), country: str(fd, "country"), note: str(fd, "note").trim().slice(0, 200) || undefined, isDefault: fd.get("isDefault") === "on",
  }, id);
  if (!saved) return { ok: false, formError: "That address no longer exists." };
  revalidatePath("/account/addresses");
  return { ok: true, message: id ? "Address updated" : "Address added", stamp: Date.now() };
}

export async function setDefaultAddressAction(id: string): Promise<boolean> {
  const viewer = await requireCustomer();
  const ok = await setDefaultAddress(viewer.id, id);
  revalidatePath("/account/addresses");
  return ok;
}

export async function deleteAddressAction(id: string): Promise<boolean> {
  const viewer = await requireCustomer();
  const ok = await deleteAddress(viewer.id, id);
  revalidatePath("/account/addresses");
  return ok;
}

type TicketKeys = "subject" | "priority" | "description" | "type";

export async function createTicketAction(_prev: ActionState, fd: FormData): Promise<ActionState<TicketKeys>> {
  const viewer = await requireCustomer();
  const type = str(fd, "type") as TicketType;
  const priority = str(fd, "priority") as TicketPriority;
  const errors = compact<TicketKeys>({
    subject: str(fd, "subject").trim().length >= 4 ? undefined : "Add a short subject (4+ characters).",
    type: TICKET_TYPES.includes(type) ? undefined : "Choose a type.",
    priority: TICKET_PRIORITIES.includes(priority) ? undefined : "Choose how urgent this is.",
    description: str(fd, "description").trim().length >= 20 ? undefined : "Tell us a bit more — at least 20 characters.",
  });
  if (Object.keys(errors).length) return { ok: false, errors };
  let orderNumber: number | undefined;
  let seller: string | undefined;
  const rel = str(fd, "related");
  if (rel) {
    const [num, sid] = rel.split("|");
    const order = (await listCustomerOrders(viewer.id)).find((o) => o.number === Number(num));
    const sub = order?.subOrders.find((s) => s.id === sid);
    if (!order || !sub) return { ok: false, formError: "That order isn’t on your account." };
    orderNumber = order.number;
    seller = sub.seller;
  }
  const t = await createTicket(viewer.id, { subject: str(fd, "subject").trim().slice(0, 140), type, priority, description: str(fd, "description").trim().slice(0, 1000), orderNumber, seller });
  revalidatePath("/account/support");
  return { ok: true, message: `Ticket ${t.id} opened. Replies by email aren’t connected yet — check back here.`, stamp: Date.now() };
}

export async function setTicketStatusAction(id: string, status: "Resolved" | "Open"): Promise<boolean> {
  const viewer = await requireCustomer();
  const ok = await setTicketStatus(viewer.id, id, status);
  revalidatePath("/account/support");
  return ok;
}
