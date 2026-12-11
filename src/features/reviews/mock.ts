import { PRODUCTS } from "@/features/catalog/mock";
import { between, isoDaysAgo, pick, seeded } from "@/lib/random";
import type { Review } from "./types";

const NAMES = ["Priya N.", "Tomás R.", "Hannah K.", "Marcus O.", "Aiko S.", "Daniel F.", "Leah M.", "Sam P.", "Grace L.", "Omar H.", "Elena R.", "Noah B."];
const TEMPLATES: [number, string, string][] = [
  [5, "Exactly as described", "Arrived quickly and well packed. Quality is even better than I expected — would buy from this seller again."],
  [5, "Worth every penny", "I compared a few listings and this was the best value. Feels premium and works perfectly."],
  [4, "Great, one small nitpick", "Really happy overall. Packaging could be a bit less bulky, but the product itself is lovely."],
  [4, "Solid purchase", "Does what it says. Delivery took a day longer than estimated, but the seller kept me updated."],
  [3, "Good, not great", "It’s fine for the price. Slightly smaller than the photos suggested — check the dimensions."],
  [2, "Arrived damaged", "The box was crushed and there was a scuff on one side. Seller offered a replacement quickly though."],
];
const REPLIES = ["Thank you for the kind words — we’re so glad it arrived safely!", "Sorry about that! We’ve sent a replacement and improved our packaging.", "Thanks for the feedback — we’ve added exact dimensions to the listing."];

// Seller-hub reviews from the Vendor Product Reviews design.
const MF_REVIEWS: [number, string, string, number, string, { kind: "image" | "pdf" | "audio"; name: string }[], string, string, boolean, string][] = [
  [212, "mf-399", "Priya N.", 5, "Heavier than I expected in the best way — keeps coffee hot and the glaze is even prettier in person. Already ordered a second for my partner.", [{ kind: "image", name: "mug-window-light.jpg" }, { kind: "image", name: "mug-desk.jpg" }], "Thank you, Priya! The speckled glaze varies kiln to kiln, so yours really is one of a kind.", "2026-12-06", true, "ST-48213"],
  [211, "mf-401", "Tomás R.", 4, "Clean layout and the hyperlinks work perfectly in GoodNotes. Would love a Monday-start version.", [{ kind: "pdf", name: "goodnotes-screenshot.pdf" }], "", "2026-12-05", true, "ST-48190"],
  [209, "mf-397", "Hannah K.", 2, "Beautiful lamp but the shade arrived dented on one side. The base is perfect.", [{ kind: "image", name: "dented-shade.jpg" }, { kind: "audio", name: "voice-note.m4a" }], "", "2026-12-03", true, "ST-48077"],
  [207, "mf-389", "Marcus O.", 5, "Took it on three trips already. Fits a long weekend easily and the leather handles are softening nicely.", [], "So glad it’s travelling well — a little wax every few months keeps it waterproof.", "2026-11-29", true, "ST-47851"],
  [205, "mf-398", "Aiko S.", 5, "Fountain pen friendly, no bleed at all. The linen cover feels lovely.", [], "", "2026-11-27", true, "ST-47702"],
  [204, "mf-392", "Daniel F.", 3, "Nice board but smaller than the photos suggested. Maybe add dimensions to the listing?", [], "Fair point, Daniel — we’ve added exact dimensions and a scale photo to the listing.", "2026-11-24", true, "ST-47566"],
  [201, "mf-383", "Leah M.", 4, "Smells amazing, burns evenly. Only wish it came in a larger size.", [], "", "2026-11-20", true, "ST-47310"],
  [198, "mf-395", "Guest review", 1, "Buy cheap wallets at my link instead!!!", [], "", "2026-11-18", false, "ST-47188"],
];

const rand = seeded(5);
const generated: Review[] = [];
let n = 9000;
for (const p of PRODUCTS) {
  if (p.reviewCount === 0 || p.storeId === "marlow-and-finch") continue;
  const count = 3 + (p.rank % 3);
  for (let i = 0; i < count; i++) {
    const [rating, title, body] = TEMPLATES[(p.rank + i * 2) % TEMPLATES.length];
    const r = Math.min(5, Math.max(1, Math.round(rating + (p.rating - 4.5))));
    generated.push({
      id: `rev-${n}`,
      number: n--,
      productId: p.id,
      productName: p.name,
      storeId: p.storeId,
      seller: p.seller,
      customerName: pick(rand, NAMES),
      rating: r,
      title,
      body,
      variant: p.variants.map((v) => v.values[i % v.values.length]).join(" · ") || "Standard",
      date: isoDaysAgo(between(rand, 1, 120)).slice(0, 10),
      status: i === 2 && p.rank % 11 === 0 ? "Hidden" : i === 3 && p.rank % 7 === 0 ? "Pending" : "Published",
      verified: true,
      helpful: between(rand, 0, 48),
      attachments: i === 0 && p.rank % 4 === 0 ? [{ kind: "image", name: "photo.jpg" }] : [],
      reply: r <= 3 || i === 0 ? REPLIES[(p.rank + i) % REPLIES.length] : undefined,
      orderRef: `ST-${40000 + n}`,
    });
  }
}

const mf: Review[] = MF_REVIEWS.map(([num, productId, customerName, rating, body, attachments, reply, date, verified, orderRef]) => {
  const p = PRODUCTS.find((x) => x.id === productId)!;
  return { id: `rev-${num}`, number: num, productId, productName: p.name, storeId: p.storeId, seller: p.seller, customerName, rating, title: body.split(/[.—!]/)[0].slice(0, 48), body, variant: p.variants[0]?.values[0] ?? "Standard", date, status: verified ? "Published" : "Pending", verified, helpful: rating * 3, attachments, reply: reply || undefined, orderRef };
});

export const REVIEWS: Review[] = [...mf, ...generated];
