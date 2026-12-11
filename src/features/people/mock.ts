import { between, isoDaysAgo, seeded } from "@/lib/random";
import type { Customer } from "./types";

const FIRST = ["Maya", "Robert", "Aisha", "Daniel", "Chloé", "Yuki", "Priya", "Tomás", "Hannah", "Marcus", "Aiko", "Leah", "Sam", "Grace", "Omar", "Noah", "Elena", "Ravi", "Sofia", "Liam", "Fatima", "Jonas", "Mei", "Isaac", "Zara", "Owen", "Lucía", "Theo", "Amara", "Felix"];
const LAST = ["Chen", "Dunmore", "Karimi", "Okafor", "Martin", "Tanaka", "Nair", "Rivera", "Kim", "Osei", "Sato", "Moore", "Patel", "Liu", "Haddad", "Fischer", "Rossi", "Mehta", "García", "Byrne", "Ali", "Berg", "Wong", "Cohen", "Ahmed", "Price", "Ferrer", "Novak", "Eze", "Wagner"];
const CITIES = ["Brooklyn, NY", "Portland, OR", "Austin, TX", "Chicago, IL", "Denver, CO", "Seattle, WA", "Boston, MA", "San Jose, CA", "Atlanta, GA", "Miami, FL"];
const DOMAINS = ["gmail.com", "outlook.com", "icloud.com", "proton.me"];

const rand = seeded(85);

export const CUSTOMERS: Customer[] = FIRST.map((first, i) => {
  const last = LAST[i];
  const blocked = i === 13 || i === 22;
  return {
    id: `cus-${String(i + 1).padStart(3, "0")}`,
    firstName: first,
    lastName: last,
    name: `${first} ${last}`,
    email: `${first.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")}.${last.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")}@${DOMAINS[i % DOMAINS.length]}`,
    phone: `+1 (${between(rand, 201, 989)}) 555-${String(between(rand, 100, 9999)).padStart(4, "0")}`,
    city: CITIES[i % CITIES.length],
    joinedAt: isoDaysAgo(between(rand, 20, 900)),
    status: blocked ? "Blocked" : "Active",
    ordersCount: 0,
    totalSpent: 0,
  };
});

/** The signed-in shopper in preview mode (persona "Maya" from the PRD). */
export const PREVIEW_CUSTOMER_ID = "cus-001";
