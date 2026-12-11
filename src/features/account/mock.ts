import { isoDaysAgo } from "@/lib/random";
import type { AssistThread, Profile, SavedAddress, SupportTicket } from "./types";

const ME = "cus-001";

export const PROFILES: Profile[] = [
  { customerId: ME, firstName: "Maya", lastName: "Chen", phoneCode: "+1", phone: "(718) 555-0136", email: "maya.chen@gmail.com", emailVerified: true, memberSince: "2023-03-14" },
];

export const ADDRESSES: SavedAddress[] = [
  { id: "adr-1", customerId: ME, label: "Home", name: "Maya Chen", phoneCode: "+1", phone: "(718) 555-0136", street: "214 Kent Ave", apt: "Apt 5C", city: "Brooklyn", region: "NY", zip: "11249", country: "United States", note: "Buzz 5C — leave with the front desk if no answer.", isDefault: true, usedCount: 12 },
  { id: "adr-2", customerId: ME, label: "Office", name: "Maya Chen", phoneCode: "+1", phone: "(718) 555-0136", street: "55 Water St", apt: "Floor 21", city: "New York", region: "NY", zip: "10041", country: "United States", isDefault: false, usedCount: 2 },
];

export const TICKETS: SupportTicket[] = [
  { id: "TK-20418", customerId: ME, subject: "Refund not showing for my returned earrings", type: "Refund & returns", priority: "High", status: "In progress", orderNumber: 100118, seller: "Atelier Nomad", createdAt: isoDaysAgo(5, 9, 42), updatedAt: isoDaysAgo(2, 14, 14), description: "I returned the Pavé Huggie Hoop Earrings on Nov 28 using the prepaid label. Tracking shows the seller received them on Dec 2, but the refund still isn’t on my card.", attachments: 2, reply: { from: "Stoa Support", at: isoDaysAgo(2, 14, 14), text: "Thanks for the photos. Atelier Nomad confirmed the return passed inspection — the refund was issued through Stripe today and should reach your card in 5–10 business days." } },
  { id: "TK-20391", customerId: ME, subject: "Coupon rejected at checkout", type: "Payment & checkout", priority: "Medium", status: "Open", createdAt: isoDaysAgo(3, 18, 5), updatedAt: isoDaysAgo(3, 18, 5), description: "The code says it applies to orders over $60. My cart was $84.50 across two sellers but checkout says the coupon is not valid.", attachments: 1 },
  { id: "TK-20277", customerId: ME, subject: "Package marked delivered but never arrived", type: "Order & delivery", priority: "Urgent", status: "Resolved", orderNumber: 100087, seller: "Maison Lune", createdAt: isoDaysAgo(19, 8, 30), updatedAt: isoDaysAgo(16, 11, 2), description: "The order shows Delivered but nothing was left at my door or with the building concierge.", attachments: 0, reply: { from: "Stoa Support", at: isoDaysAgo(16, 11, 2), text: "The carrier confirmed a mis-delivery. The seller cancelled the package and your payment authorization was released." } },
  { id: "TK-20102", customerId: ME, subject: "Can’t update my phone number on profile", type: "Account & security", priority: "Low", status: "Closed", createdAt: isoDaysAgo(41, 16, 18), updatedAt: isoDaysAgo(38, 10, 45), description: "Saving my profile with a new UK number (+44) shows an error and the old number stays.", attachments: 0, reply: { from: "Stoa Support", at: isoDaysAgo(38, 10, 45), text: "This was a validation bug for non-US numbers and has been fixed. Please try again — let us know if it still fails." } },
];

/** Past Stoa Assist conversations (history only — the assistant itself is not connected). */
export const ASSIST_THREADS: AssistThread[] = [
  { id: "a1", customerId: ME, title: "Garmin Venu 3 — delivery", seller: "Pixel Harbor", orderNumber: 100196, subOrderId: "100196-2", updatedAt: isoDaysAgo(0, 14, 34), unread: true, messages: [
    { from: "me", text: "Hi! When will my Garmin Venu 3 from Pixel Harbor arrive?", at: isoDaysAgo(0, 14, 31) },
    { from: "assist", text: "Your Pixel Harbor package (#100196-2) is confirmed and ships Express. It’s scheduled to arrive Sat, Dec 12 — you’ll get an update the moment it’s handed to the courier.", at: isoDaysAgo(0, 14, 31) },
  ] },
  { id: "a2", customerId: ME, title: "Return — Ninja Air Fryer", seller: "Kettle & Co.", orderNumber: 100051, subOrderId: "100051-1", updatedAt: isoDaysAgo(65, 16, 2), unread: false, messages: [
    { from: "me", text: "The basket coating on my air fryer is peeling after one use. Can I return it?", at: isoDaysAgo(69, 10, 2) },
    { from: "assist", text: "Sorry about that — that’s covered by Stoa’s 30-day returns. I’ve opened a return with Kettle & Co. and emailed you a prepaid UPS label.", at: isoDaysAgo(69, 10, 2) },
    { from: "assist", text: "Kettle & Co. received it today. Your refund is on its way to Google Pay — expect it in 5–10 business days.", at: isoDaysAgo(65, 16, 2) },
  ] },
  { id: "a3", customerId: ME, title: "Sizing — Chelsea boots", seller: "Atelier Nomad", updatedAt: isoDaysAgo(38, 18, 12), unread: false, messages: [
    { from: "me", text: "Do the Leather Chelsea Boots run true to size? I’m usually a 10.", at: isoDaysAgo(38, 18, 12) },
    { from: "assist", text: "Atelier Nomad says they run about half a size large, and most reviewers who wear a 10 chose 9.5. The leather softens after a week of wear.", at: isoDaysAgo(38, 18, 12) },
  ] },
];
