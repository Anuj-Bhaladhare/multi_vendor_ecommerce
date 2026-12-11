/**
 * Customer account data boundary (in-memory mock; resets on server restart).
 * Every function takes the viewer's customerId and only touches that customer's records.
 */
import { ADDRESSES, ASSIST_THREADS, PROFILES, TICKETS } from "./mock";
import type { AssistThread, Profile, SavedAddress, SupportTicket, TicketPriority, TicketType } from "./types";

export async function getProfile(customerId: string): Promise<Profile | null> {
  return PROFILES.find((p) => p.customerId === customerId) ?? null;
}

export async function updateProfile(customerId: string, patch: Pick<Profile, "firstName" | "lastName" | "phoneCode" | "phone" | "email">): Promise<Profile | null> {
  const p = PROFILES.find((x) => x.customerId === customerId);
  if (!p) return null;
  if (patch.email.toLowerCase() !== p.email.toLowerCase()) p.emailVerified = false;
  Object.assign(p, patch);
  return p;
}

export async function listAddresses(customerId: string): Promise<SavedAddress[]> {
  return ADDRESSES.filter((a) => a.customerId === customerId).sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
}

export type AddressInput = Omit<SavedAddress, "id" | "customerId" | "usedCount">;

export async function saveAddress(customerId: string, input: AddressInput, id?: string): Promise<SavedAddress | null> {
  const mine = ADDRESSES.filter((a) => a.customerId === customerId);
  let rec: SavedAddress | undefined;
  if (id) {
    rec = mine.find((a) => a.id === id);
    if (!rec) return null;
    Object.assign(rec, input);
  } else {
    rec = { ...input, id: `adr-${Date.now().toString(36)}`, customerId, usedCount: 0 };
    ADDRESSES.push(rec);
  }
  if (rec.isDefault || mine.length === 0) for (const a of ADDRESSES) if (a.customerId === customerId) a.isDefault = a.id === rec.id;
  return rec;
}

export async function setDefaultAddress(customerId: string, id: string): Promise<boolean> {
  if (!ADDRESSES.some((a) => a.customerId === customerId && a.id === id)) return false;
  for (const a of ADDRESSES) if (a.customerId === customerId) a.isDefault = a.id === id;
  return true;
}

export async function deleteAddress(customerId: string, id: string): Promise<boolean> {
  const i = ADDRESSES.findIndex((a) => a.customerId === customerId && a.id === id);
  if (i < 0) return false;
  const [removed] = ADDRESSES.splice(i, 1);
  if (removed.isDefault) {
    const next = ADDRESSES.find((a) => a.customerId === customerId);
    if (next) next.isDefault = true;
  }
  return true;
}

export async function listTickets(customerId: string): Promise<SupportTicket[]> {
  return TICKETS.filter((t) => t.customerId === customerId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function createTicket(customerId: string, input: { subject: string; type: TicketType; priority: TicketPriority; description: string; orderNumber?: number; seller?: string }): Promise<SupportTicket> {
  const max = Math.max(20000, ...TICKETS.map((t) => Number(t.id.slice(3))));
  const now = new Date().toISOString().slice(0, 16);
  const t: SupportTicket = { id: `TK-${max + 1}`, customerId, status: "Open", createdAt: now, updatedAt: now, attachments: 0, ...input };
  TICKETS.unshift(t);
  return t;
}

export async function setTicketStatus(customerId: string, id: string, status: "Resolved" | "Open"): Promise<boolean> {
  const t = TICKETS.find((x) => x.customerId === customerId && x.id === id);
  if (!t) return false;
  t.status = status;
  t.updatedAt = new Date().toISOString().slice(0, 16);
  return true;
}

export async function listAssistThreads(customerId: string): Promise<AssistThread[]> {
  return ASSIST_THREADS.filter((t) => t.customerId === customerId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

