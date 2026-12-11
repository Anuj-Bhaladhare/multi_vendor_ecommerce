import { slugify } from "@/lib/utils";
import { between, isoDaysAgo, seeded } from "@/lib/random";
import type { Category, Product, Store } from "./types";

// ---------------------------------------------------------------------------
// Categories (Home mega menu)
// ---------------------------------------------------------------------------
const NESTED: Record<string, string[]> = {
  "Women's Fashion": ["Women's Clothing|Dresses,Tops & Blouses,T-Shirts,Knitwear,Jeans,Trousers,Skirts,Jumpsuits", "Women's Outerwear|Coats,Trench Coats,Puffer Jackets,Blazers,Leather Jackets", "Women's Footwear|Flats,Heels,Boots,Sneakers,Sandals,Slippers", "Women's Bags|Crossbody Bags,Totes,Shoulder Bags,Clutches,Backpacks", "Women's Jewelry|Earrings,Necklaces,Rings,Bracelets,Anklets", "Lingerie & Loungewear|Bras,Underwear,Sleepwear,Robes,Loungewear Sets"],
  "Men's Fashion": ["Men's Watches|Fashion Watches,Sports Watches,Business Watches,Smart Watches", "Men's Clothing|Shirts,T-Shirts,Polo Shirts,Hoodies,Sweaters,Jeans,Pants,Socks & Hosiery", "Men's Footwear|Shoes,Boots,Sneakers,Loafers & Slip-Ons,Outdoor Shoes,Sandals,Slippers", "Men's Eyewear|Eyeglasses,Sunglasses,Fashion Glasses", "Men's Bags & Wallets|Fashion Backpacks,Business Bags,Wallets,Cardholders,Weekenders", "Men's Jewelry|Bracelets,Necklaces,Rings,Cufflinks"],
  "Kid's Fashion": ["Baby 0–24 Months|Rompers,Bodysuits,Sleep Sacks,Baby Shoes,Bibs", "Girls' Clothing|Dresses,Leggings,Cardigans,Tops,Jackets,Skirts", "Boys' Clothing|T-Shirts,Joggers,Hoodies,Shirts,Jackets,Shorts", "Kids' Sleepwear|Pajama Sets,Nightgowns,Robes,Onesies", "Kids' Footwear|Sneakers,Rain Boots,Sandals,School Shoes,Slippers", "Kids' Accessories|Hats,Mittens,Backpacks,Hair Clips,Sunglasses"],
  "Health & Beauty": ["Skincare|Cleansers,Serums,Moisturizers,Face Masks,Eye Care,Toners", "Sun Care|Face SPF,Body SPF,After-Sun,Self-Tanners", "Haircare|Shampoo,Conditioner,Hair Treatments,Styling Products,Hair Color", "Hair Tools|Hair Dryers,Straighteners,Curling Irons,Brushes & Combs", "Fragrance|Eau de Parfum,Eau de Toilette,Body Mists,Gift Sets", "Wellness|Vitamins,Supplements,Sleep Aids,Massage Tools,Oral Care"],
  "Phones & Gadgets": ["Smartphones|iPhone,Samsung Galaxy,Google Pixel,OnePlus,Refurbished Phones", "Cases & Protection|Phone Cases,Screen Protectors,MagSafe Accessories,Phone Wallets", "Chargers & Power|Wall Chargers,Power Banks,Cables,Wireless Chargers,Car Chargers", "Mobile Audio|Wireless Earbuds,Headphones,Bluetooth Speakers", "Wearables|Smartwatches,Fitness Trackers,Smart Rings,Watch Bands", "Tablets|iPad,Android Tablets,Styluses,Tablet Keyboards"],
  Electronics: ["Computers|Laptops,Desktops,Monitors,Docking Stations,Mini PCs", "Computer Accessories|Mice,Keyboards,Webcams,External Storage,USB Hubs", "Audio|Headphones,Speakers,Turntables,Soundbars,Microphones", "Gaming|Consoles,Controllers,Video Games,Gaming Headsets,Gaming Chairs", "Cameras|Mirrorless Cameras,Lenses,Action Cameras,Drones,Tripods", "Home Tech|E-Readers,Smart Home,Streaming Devices,Projectors"],
  "Home & Kitchen": ["Cookware|Dutch Ovens,Skillets,Saucepans,Bakeware,Knife Sets", "Coffee & Tea|Espresso Machines,Coffee Grinders,Kettles,Pour-Over,Tea Sets", "Small Appliances|Air Fryers,Blenders,Vacuums,Toasters,Stand Mixers", "Bedding|Duvet Sets,Sheets,Pillows,Throws,Mattress Toppers", "Tableware|Dinner Sets,Glassware,Cutlery,Serveware,Mugs", "Home Decor|Shelving,Lighting,Vases,Mirrors,Candles"],
  "Books & Stationery": ["Fiction|Literary Fiction,Mystery & Thriller,Sci-Fi & Fantasy,Romance", "Non-Fiction|Biography,History,Business,Cookbooks,Self-Help", "Kids’ Books|Picture Books,Early Readers,Middle Grade,Young Adult", "Notebooks|Dotted,Lined,Sketchbooks,Journals", "Writing|Fountain Pens,Gel Pens,Pencils,Inks", "Desk|Planners,Organizers,Desk Pads,Desk Lamps"],
  "Sports & Outdoors": ["Fitness|Dumbbells,Kettlebells,Resistance Bands,Benches,Exercise Bikes", "Running|Running Shoes,Apparel,GPS Watches,Hydration", "Cycling|Helmets,Bike Lights,Bike Tools,Cycling Apparel", "Camping|Tents,Sleeping Bags,Camp Stoves,Lanterns,Backpacks", "Yoga|Yoga Mats,Blocks,Straps,Yoga Apparel", "Recovery|Foam Rollers,Massage Guns,Compression Wear"],
  "Toys & Games": ["Building Sets|LEGO,Magnetic Tiles,Wooden Blocks,Marble Runs", "Board Games|Family Games,Strategy Games,Party Games,Cooperative Games", "Puzzles|Jigsaw Puzzles,3D Puzzles,Brain Teasers", "Plush Toys|Teddy Bears,Stuffed Animals,Character Plush", "Outdoor Play|Scooters,Swings,Water Toys,Sports Sets", "STEM Toys|Coding Kits,Science Kits,Robotics,Microscopes"],
};

const CAT_META: [string, Category["icon"], string, string[]][] = [
  ["Women's Fashion", "shirt", "18.2k", ["Clothing", "Footwear", "Bags", "Jewelry", "Accessories"]],
  ["Men's Fashion", "shirt", "12.7k", ["Clothing", "Footwear", "Watches", "Eyewear", "Bags & Accessories"]],
  ["Kid's Fashion", "baby", "6.4k", ["Baby", "Clothing", "Sleepwear", "Footwear"]],
  ["Health & Beauty", "sparkles", "9.1k", ["Skincare", "Sun care", "Hair tools"]],
  ["Phones & Gadgets", "smartphone", "4.3k", ["Smartphones", "Power", "Mobile audio", "Wearables", "Accessories"]],
  ["Electronics", "laptop", "7.8k", ["Computers", "Accessories", "Audio", "Gaming", "Home tech"]],
  ["Home & Kitchen", "sofa", "15.6k", ["Cookware", "Coffee & tea", "Small appliances", "Bedding", "Tableware", "Home decor"]],
  ["Books & Stationery", "book-open", "22.0k", ["Notebooks", "Planners", "Prints", "Digital downloads"]],
  ["Sports & Outdoors", "dumbbell", "5.2k", ["Running", "Camping", "Fitness"]],
  ["Toys & Games", "puzzle", "3.9k", ["Building sets", "Board games", "Plush"]],
];

export const CATEGORIES: Category[] = CAT_META.map(([name, icon, countLabel, types]) => ({
  slug: slugify(name),
  name,
  icon,
  countLabel,
  types,
  groups: NESTED[name].map((g) => {
    const [gname, rest] = g.split("|");
    return { name: gname, items: rest.split(",") };
  }),
}));

// ---------------------------------------------------------------------------
// Stores
// ---------------------------------------------------------------------------
type StoreSeed = [name: string, initials: string, tagline: string, city: string, cats: number[], rating: number, reviews: number, products: number, open: boolean, tint: Store["tint"], brands: string[], since: number, owner: string, status?: Store["status"]];

const STORE_SEEDS: StoreSeed[] = [
  ["Atelier Nomad", "AN", "Beauty of exquisite craftsmanship", "Santa Fe, NM", [0, 1], 4.8, 2140, 312, true, "accent", ["Luna Rae", "Solstice Fine", "Cordova Leather", "Fable & Flint"], 2019, "Inès Moreau"],
  ["Pixel Harbor", "PH", "The newest phones, authorized and warrantied", "San Jose, CA", [4, 5], 4.8, 2400, 186, true, "info", ["Apple", "Samsung", "Google", "Garmin"], 2021, "Kevin Tran"],
  ["Northwind Audio", "NA", "Hear every detail", "Portland, OR", [5, 4], 4.9, 2100, 186, true, "brand", ["Sony", "Apple", "Bose"], 2018, "Ruth Halvorsen"],
  ["Maison Lune", "ML", "Slow fashion, made to last", "Brooklyn, NY", [0], 4.8, 1400, 312, true, "accent", ["Maison Lune", "Vince"], 2020, "Claire Dubois"],
  ["Kettle & Co.", "K&", "Cookware for the everyday cook", "Austin, TX", [6], 4.9, 3300, 428, true, "neutral", ["Le Creuset", "Breville", "Ninja"], 2017, "Sam Whitaker"],
  ["Little Sprout", "LS", "Organic cotton for little ones", "Denver, CO", [2, 9], 4.8, 980, 154, false, "info", ["Little Sprout", "Hanna Andersson"], 2022, "Maya Lindqvist"],
  ["Verde Botanics", "VB", "Clinical skincare, clean formulas", "Portland, OR", [3], 4.7, 3810, 211, true, "brand", ["CeraVe", "The Ordinary", "La Roche-Posay"], 2019, "Elena Ruiz"],
  ["Urban Thread", "UT", "Everyday essentials, better made", "Chicago, IL", [1, 0], 4.6, 1720, 268, true, "neutral", ["J.Crew", "Levi’s", "Uniqlo"], 2020, "Marcus Bell"],
  ["Hour & Hand", "H&", "Watches and accessories, curated", "Boston, MA", [1], 4.8, 2950, 94, false, "neutral", ["Seiko", "Casio", "Ray-Ban", "Allen Edmonds"], 2021, "Victor Hale"],
  ["Volt Supply", "VS", "Power, chargers and smart home", "Seattle, WA", [5, 4, 6], 4.7, 4120, 362, true, "info", ["Anker", "Logitech", "Dyson", "LG"], 2018, "Nadia Okoro"],
  ["Copperline Home", "CH", "Linen, oak and stoneware", "Asheville, NC", [6], 4.6, 760, 143, true, "brand", ["Copperline", "Parachute"], 2023, "Grace Holloway"],
  ["Stride Supply", "SS", "Step into your next run", "Boulder, CO", [8, 1], 4.7, 1980, 205, true, "accent", ["Nike", "Hoka", "Garmin"], 2022, "Diego Alvarez"],
  ["Marlow & Finch", "MF", "Stationery, ceramics and slow-made goods", "Portland, ME", [7, 6], 4.8, 1180, 20, true, "subtle", ["Marlow & Finch"], 2021, "James Dawson"],
  ["Stoa Essentials", "SE", "Everyday basics, sold by Stoa", "Brooklyn, NY", [6, 3], 4.7, 5120, 12, true, "ink", ["Stoa Essentials"], 2016, "Stoa Marketplace"],
  ["Lumen Home Electronics", "LH", "Smart lighting and home tech", "Denver, CO", [5, 6], 4.6, 1410, 6, true, "info", ["Philips Hue", "Lutron"], 2020, "Owen Park"],
  ["Kiln & Co. Ceramics", "KC", "Studio pottery from 40 makers", "Santa Cruz, CA", [6], 4.9, 860, 6, true, "accent", ["Kiln & Co."], 2022, "Hana Sato"],
  ["Northfield Outdoor", "NO", "Gear for long weekends outside", "Bozeman, MT", [8], 4.7, 1290, 6, true, "brand", ["Northfield", "MSR"], 2019, "Ben Ashford"],
  ["Atelier Verde", "AV", "Plant-dyed linen and loungewear", "Ojai, CA", [0], 4.5, 410, 4, true, "success", ["Atelier Verde"], 2024, "Lucía Ferrer", "Pending"],
  ["Sundial Books", "SB", "Independent bookshop since 1998", "Ann Arbor, MI", [7], 4.8, 2240, 4, false, "neutral", ["Penguin", "Vintage"], 2018, "Tom Abernathy", "Suspended"],
];

export const STORES: Store[] = STORE_SEEDS.map(([name, initials, tagline, city, cats, rating, reviews, products, open, tint, brands, since, owner, status], i) => {
  const slug = slugify(name);
  const first = owner.split(" ")[0].toLowerCase();
  return {
    id: slug,
    slug,
    name,
    initials,
    tagline,
    city,
    categorySlugs: cats.map((c) => CATEGORIES[c].slug),
    rating,
    reviews,
    productCount: products,
    isOpen: open,
    brands,
    since,
    tint,
    status: status ?? "Active",
    isInHouse: name === "Stoa Essentials",
    owner: { name: owner, email: `${first}@${slug.replace(/-/g, "")}.com`, phone: `+1 (555) ${String(200 + i * 37).padStart(3, "0")}-${String(1000 + i * 413).slice(0, 4)}` },
    joinedAt: `${since}-0${(i % 9) + 1}-1${i % 9}`,
    ordersCount: Math.round(reviews * 1.6),
    earnings: Math.round(reviews * 1.6) * (5200 + (i % 5) * 1900),
  };
});

export const STORE_BY_NAME = new Map(STORES.map((s) => [s.name, s]));

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------
// [name, seller, price $, compare $, rating, reviews, image label]
type Raw = [string, string, number, number, number, number, string];

const RAW: Raw[] = [
  ["Linen Wrap Midi Dress", "Maison Lune", 89, 120, 4.7, 312, "dress"],
  ["Leather Crossbody Saddle Bag", "Atelier Nomad", 145, 0, 4.8, 208, "leather bag"],
  ["Cashmere Crewneck Sweater", "Maison Lune", 128, 160, 4.6, 541, "knitwear"],
  ["Pointed Suede Ballet Flats", "Urban Thread", 72, 0, 4.5, 96, "flats"],
  ["Gold Vermeil Hoop Earrings", "Atelier Nomad", 48, 0, 4.9, 1204, "earrings"],
  ["Wide-Leg Pleated Trousers", "Urban Thread", 79, 99, 4.4, 187, "trousers"],
  ["iPhone 15 Pro, 256 GB", "Pixel Harbor", 1099, 0, 4.8, 2381, "smartphone"],
  ["Samsung Galaxy S24 Ultra", "Pixel Harbor", 1199, 1299, 4.7, 1652, "smartphone"],
  ["Google Pixel 8a, 128 GB", "Volt Supply", 449, 499, 4.6, 874, "smartphone"],
  ["Anker 737 Power Bank, 24,000 mAh", "Volt Supply", 89, 110, 4.7, 3120, "power bank"],
  ["AirPods Pro (2nd generation)", "Northwind Audio", 199, 249, 4.8, 5402, "earbuds"],
  ["MagSafe Leather Wallet", "Atelier Nomad", 59, 0, 4.3, 142, "wallet"],
  ["CeraVe Hydrating Facial Cleanser, 16 oz", "Verde Botanics", 17, 0, 4.8, 8920, "cleanser"],
  ["The Ordinary Niacinamide 10% + Zinc 1%", "Verde Botanics", 12, 0, 4.6, 6410, "serum bottle"],
  ["La Roche-Posay Anthelios SPF 50 Fluid", "Verde Botanics", 36, 0, 4.7, 2210, "sunscreen"],
  ["Dyson Supersonic Hair Dryer", "Volt Supply", 429, 0, 4.8, 1830, "hair dryer"],
  ["Vitamin C Brightening Serum, 30 ml", "Verde Botanics", 34, 42, 4.5, 640, "serum"],
  ["Mulberry Silk Pillowcase, 22 Momme", "Kettle & Co.", 69, 0, 4.7, 455, "pillowcase"],
  ["MacBook Air 13″ M3, 256 GB", "Pixel Harbor", 1099, 1199, 4.9, 1104, "laptop"],
  ["Sony WH-1000XM5 Wireless Headphones", "Northwind Audio", 348, 399, 4.8, 4310, "headphones"],
  ["Kindle Paperwhite, 16 GB", "Pixel Harbor", 149, 0, 4.7, 9120, "e-reader"],
  ["LG 27″ UltraFine 4K Monitor", "Volt Supply", 399, 449, 4.6, 512, "monitor"],
  ["Logitech MX Master 3S Mouse", "Volt Supply", 99, 0, 4.8, 3870, "mouse"],
  ["Nintendo Switch OLED", "Pixel Harbor", 349, 0, 4.9, 6650, "console"],
  ["Le Creuset 5.5 qt Dutch Oven", "Kettle & Co.", 420, 0, 4.9, 2140, "dutch oven"],
  ["Breville Barista Express Espresso Machine", "Kettle & Co.", 699, 749, 4.7, 1388, "espresso machine"],
  ["Stonewashed Linen Duvet Set, Queen", "Copperline Home", 189, 0, 4.6, 402, "bedding"],
  ["Solid Oak Floating Wall Shelf", "Copperline Home", 64, 0, 4.5, 218, "shelf"],
  ["Ninja Air Fryer Max XL, 5.5 qt", "Kettle & Co.", 119, 159, 4.7, 7210, "air fryer"],
  ["Stoneware Dinner Set, 16 pc", "Copperline Home", 98, 0, 4.6, 330, "dinnerware"],
  ["Oxford Cotton Button-Down Shirt", "Urban Thread", 68, 0, 4.5, 610, "shirt"],
  ["Selvedge Slim-Fit Denim", "Urban Thread", 118, 0, 4.7, 288, "jeans"],
  ["Merino Wool Quarter-Zip", "Urban Thread", 95, 120, 4.6, 174, "knitwear"],
  ["Leather Chelsea Boots", "Atelier Nomad", 210, 0, 4.8, 520, "boots"],
  ["Seiko 5 Sports Automatic Watch", "Hour & Hand", 295, 325, 4.7, 760, "watch"],
  ["Waxed Canvas Weekender Bag", "Atelier Nomad", 165, 0, 4.8, 233, "duffel bag"],
  ["Organic Cotton Romper Set", "Little Sprout", 28, 0, 4.8, 412, "romper"],
  ["Kids’ Puffer Jacket, Ages 4–8", "Little Sprout", 54, 68, 4.6, 198, "jacket"],
  ["Light-Up Canvas Sneakers", "Little Sprout", 39, 0, 4.4, 305, "sneakers"],
  ["Rainbow Knit Cardigan", "Little Sprout", 36, 0, 4.7, 121, "cardigan"],
  ["Dino Print Pajama Set", "Little Sprout", 24, 0, 4.8, 640, "pajamas"],
  ["Water-Resistant Rain Boots", "Little Sprout", 32, 40, 4.5, 156, "rain boots"],
  ["Dyson V15 Detect Cordless Vacuum", "Volt Supply", 649, 749, 4.8, 2904, "vacuum"],
  ["Garmin Venu 3 Smartwatch", "Pixel Harbor", 399, 449, 4.7, 1320, "smartwatch"],
  ["Linen Short-Sleeve Camp Shirt", "Urban Thread", 48, 0, 4.5, 214, "shirt"],
  ["Burnished Leather Penny Loafers", "Atelier Nomad", 165, 0, 4.6, 402, "loafers"],
  ["Full-Grain Leather Dress Belt", "Hour & Hand", 42, 0, 4.7, 688, "belt"],
  ["Casio G-Shock GA-2100", "Hour & Hand", 99, 110, 4.8, 5210, "watch"],
  ["Nike Pegasus 41 Running Shoes", "Stride Supply", 130, 145, 4.7, 3140, "running shoes"],
  ["Ray-Ban Wayfarer Classic Sunglasses", "Hour & Hand", 161, 0, 4.8, 2780, "sunglasses"],
  ["Heavyweight Cotton Hoodie", "Urban Thread", 72, 90, 4.6, 530, "hoodie"],
  ["Quilted Leather Mini Backpack", "Atelier Nomad", 165, 0, 4.6, 88, "backpack"],
  ["Gold Initial Heart Pendant", "Atelier Nomad", 48, 0, 4.8, 312, "pendant"],
  ["Canvas & Leather Tote Bag", "Atelier Nomad", 95, 0, 4.5, 141, "tote bag"],
  ["Pavé Zircon Stacking Ring", "Atelier Nomad", 64, 80, 4.6, 226, "ring"],
  ["Crystal Tennis Bracelet", "Atelier Nomad", 120, 160, 4.7, 205, "bracelet"],
  ["Pavé Huggie Hoop Earrings", "Atelier Nomad", 70, 0, 4.8, 402, "earrings"],
  ["Walnut Jewelry Box, 3 Drawer", "Atelier Nomad", 90, 100, 4.8, 176, "jewelry box"],
  // In-house and other stores (admin views)
  ["Organic Cotton Bath Towel Set", "Stoa Essentials", 48, 60, 4.7, 1840, "towels"],
  ["Everyday Glass Food Storage, 10 pc", "Stoa Essentials", 36, 0, 4.6, 2210, "food storage"],
  ["Bamboo Charging Cable, 2 m", "Stoa Essentials", 14, 0, 4.5, 960, "cable"],
  ["Unscented Body Lotion, 16 oz", "Stoa Essentials", 12, 0, 4.7, 3120, "lotion"],
  ["Recycled Paper Towels, 6 Rolls", "Stoa Essentials", 9, 0, 4.4, 1430, "paper towels"],
  ["Stainless Steel Water Bottle, 24 oz", "Stoa Essentials", 22, 28, 4.8, 2760, "water bottle"],
  ["Smart LED Bulb Starter Kit", "Lumen Home Electronics", 129, 149, 4.6, 812, "smart bulbs"],
  ["Motion Sensor Night Light, 3 pk", "Lumen Home Electronics", 29, 0, 4.5, 440, "night light"],
  ["Hand-Thrown Ceramic Vase, Large", "Kiln & Co. Ceramics", 78, 0, 4.9, 214, "vase"],
  ["Speckled Espresso Cups, Set of 2", "Kiln & Co. Ceramics", 38, 0, 4.8, 166, "espresso cups"],
  ["Ultralight 2-Person Tent", "Northfield Outdoor", 289, 329, 4.7, 388, "tent"],
  ["Insulated Camp Mug, 16 oz", "Northfield Outdoor", 32, 0, 4.6, 520, "camp mug"],
  ["Plant-Dyed Linen Lounge Set", "Atelier Verde", 140, 0, 4.5, 38, "lounge set"],
  ["Hardcover Classics Box Set", "Sundial Books", 85, 0, 4.8, 290, "book set"],
];

// Vendor hub catalogue (Marlow & Finch) — [id, name, type, price $, stock, approval, published]
const MF_RAW: [number, string, "Physical" | "Digital", number, number | null, "Approved" | "Pending" | "Denied", boolean][] = [
  [401, "Printable 2027 Weekly Planner", "Digital", 12, null, "Approved", true],
  [400, "Botanical Watercolour Print Set (8 files)", "Digital", 18, null, "Approved", true],
  [399, "Hand-thrown Stoneware Mug, 12 oz", "Physical", 28, 46, "Approved", true],
  [398, "Linen Field Notebook, Dot Grid", "Physical", 16, 120, "Approved", true],
  [397, "Brass Task Lamp with Linen Shade", "Physical", 142, 7, "Approved", true],
  [395, "Full-grain Leather Card Wallet", "Physical", 48, 64, "Approved", true],
  [394, "Merino Wool Throw, Oat", "Physical", 129, 18, "Approved", false],
  [392, "Oiled Walnut Serving Board", "Physical", 64, 3, "Approved", true],
  [390, "Ceramic Pour-Over Coffee Set", "Physical", 58, 32, "Pending", true],
  [389, "Waxed Canvas Weekender Bag", "Physical", 189, 12, "Approved", true],
  [388, "Home Pottery Basics — Video Workshop", "Digital", 39, null, "Pending", true],
  [386, "Recycled Kraft Gift Wrap, 3 Rolls", "Physical", 14, 210, "Approved", true],
  [385, "Sage Linen Napkins, Set of 4", "Physical", 34, 0, "Approved", false],
  [383, "Cedar & Fig Soy Candle", "Physical", 26, 88, "Approved", true],
  [381, "Pressed Botanicals Wall Calendar 2027", "Physical", 22, 140, "Approved", true],
  [379, "Meal Planner & Grocery List Printable", "Digital", 6, null, "Approved", true],
  [377, "Hand-bound Leather Sketchbook, A5", "Physical", 38, 25, "Denied", false],
  [376, "Speckled Stoneware Dinner Plate", "Physical", 32, 54, "Approved", true],
  [374, "Olive Wood Salad Servers", "Physical", 29, 41, "Approved", true],
  [372, "Wedding Invitation Template Suite", "Digital", 24, null, "Approved", true],
];

const KNOWN_BRANDS = ["Sony", "Samsung", "Google", "Anker", "Dyson", "Le Creuset", "Breville", "Ninja", "Logitech", "LG", "Nintendo", "CeraVe", "The Ordinary", "La Roche-Posay", "Seiko", "Casio", "Garmin", "Nike", "Ray-Ban"];
const NAME_BRANDS: Record<string, string> = { iPhone: "Apple", AirPods: "Apple", MacBook: "Apple", Kindle: "Amazon", MagSafe: "Apple" };
const MEN_META: Record<string, [string, string]> = {
  "Garmin Venu 3 Smartwatch": ["Watches", "Garmin"],
  "Linen Short-Sleeve Camp Shirt": ["Clothing", "J.Crew"],
  "Burnished Leather Penny Loafers": ["Footwear", "G.H. Bass"],
  "Full-Grain Leather Dress Belt": ["Bags & Accessories", "Allen Edmonds"],
  "Casio G-Shock GA-2100": ["Watches", "Casio"],
  "Nike Pegasus 41 Running Shoes": ["Footwear", "Nike"],
  "Oxford Cotton Button-Down Shirt": ["Clothing", "J.Crew"],
  "Seiko 5 Sports Automatic Watch": ["Watches", "Seiko"],
  "Ray-Ban Wayfarer Classic Sunglasses": ["Eyewear", "Ray-Ban"],
  "Selvedge Slim-Fit Denim": ["Clothing", "Levi’s"],
  "Leather Chelsea Boots": ["Footwear", "Blundstone"],
  "Heavyweight Cotton Hoodie": ["Clothing", "Uniqlo"],
  "Merino Wool Quarter-Zip": ["Clothing", "Uniqlo"],
  "Waxed Canvas Weekender Bag": ["Bags & Accessories", "Filson"],
};

const IMG_KIND: Record<string, [category: number, kind: string]> = {
  dress: [0, "Clothing"], "leather bag": [0, "Bags"], knitwear: [0, "Clothing"], flats: [0, "Footwear"], earrings: [0, "Jewelry"], trousers: [0, "Clothing"],
  pendant: [0, "Jewelry"], "tote bag": [0, "Bags"], ring: [0, "Jewelry"], bracelet: [0, "Jewelry"], "jewelry box": [0, "Accessories"], backpack: [0, "Bags"], "lounge set": [0, "Clothing"],
  smartphone: [4, "Smartphones"], "power bank": [4, "Power"], earbuds: [4, "Mobile audio"], wallet: [4, "Accessories"], smartwatch: [1, "Watches"], cable: [4, "Power"],
  cleanser: [3, "Skincare"], "serum bottle": [3, "Skincare"], sunscreen: [3, "Sun care"], "hair dryer": [3, "Hair tools"], serum: [3, "Skincare"], lotion: [3, "Skincare"],
  pillowcase: [6, "Bedding"], laptop: [5, "Computers"], headphones: [5, "Audio"], "e-reader": [5, "Home tech"], monitor: [5, "Computers"], mouse: [5, "Accessories"], console: [5, "Gaming"],
  "dutch oven": [6, "Cookware"], "espresso machine": [6, "Coffee & tea"], bedding: [6, "Bedding"], shelf: [6, "Home decor"], "air fryer": [6, "Small appliances"], dinnerware: [6, "Tableware"],
  vacuum: [6, "Small appliances"], towels: [6, "Bedding"], "food storage": [6, "Tableware"], "paper towels": [6, "Home decor"], "smart bulbs": [5, "Home tech"], "night light": [6, "Home decor"],
  vase: [6, "Home decor"], "espresso cups": [6, "Tableware"], shirt: [1, "Clothing"], jeans: [1, "Clothing"], boots: [1, "Footwear"], watch: [1, "Watches"], "duffel bag": [1, "Bags & Accessories"],
  loafers: [1, "Footwear"], belt: [1, "Bags & Accessories"], "running shoes": [1, "Footwear"], sunglasses: [1, "Eyewear"], hoodie: [1, "Clothing"],
  romper: [2, "Baby"], jacket: [2, "Clothing"], sneakers: [2, "Footwear"], cardigan: [2, "Clothing"], pajamas: [2, "Sleepwear"], "rain boots": [2, "Footwear"],
  tent: [8, "Camping"], "camp mug": [8, "Camping"], "water bottle": [8, "Fitness"], "book set": [7, "Notebooks"],
};

const COLORS = ["Ivory", "Black", "Navy", "Sage", "Oat", "Rust"];
const SIZES = ["XS", "S", "M", "L", "XL"];

function variantsFor(categoryIdx: number, kind: string): Product["variants"] {
  if (categoryIdx === 0 || categoryIdx === 1 || categoryIdx === 2) {
    if (kind === "Clothing" || kind === "Sleepwear" || kind === "Baby") return [{ name: "Colour", values: COLORS.slice(0, 4) }, { name: "Size", values: categoryIdx === 2 ? ["2T", "3T", "4T", "5"] : SIZES }];
    if (kind === "Footwear") return [{ name: "Colour", values: COLORS.slice(1, 4) }, { name: "Size", values: ["6", "7", "8", "9", "10", "11"] }];
    return [{ name: "Colour", values: ["Gold", "Silver", "Rose gold"].slice(0, kind === "Jewelry" ? 3 : 2) }];
  }
  if (kind === "Smartphones" || kind === "Computers") return [{ name: "Colour", values: ["Natural", "Black", "Blue"] }, { name: "Storage", values: ["128 GB", "256 GB", "512 GB"] }];
  if (kind === "Watches") return [{ name: "Colour", values: ["Ivory", "Black"] }, { name: "Case", values: ["41 mm", "45 mm"] }];
  return [];
}

function describe(name: string, seller: string, kind: string): string {
  return `${name} — sold and shipped by ${seller}, a Stoa-verified seller. Brand-new, covered by the manufacturer’s warranty and dispatched within one business day. ${kind === "Digital downloads" ? "Instant download after purchase." : "Packed with care in recyclable materials."}`;
}

const rand = seeded(172);

const storefront: Product[] = RAW.map(([name, seller, price, compare, rating, reviews, img], i) => {
  const store = STORE_BY_NAME.get(seller)!;
  const [catIdx, kindDefault] = IMG_KIND[img] ?? [6, "Home decor"];
  const men = MEN_META[name];
  const categoryIdx = men ? 1 : i < 43 && i >= 30 && i < 36 ? 1 : catIdx;
  const kind = men ? men[0] : kindDefault;
  const firstWord = name.split(/[\s,]/)[0];
  const brand = men?.[1] ?? NAME_BRANDS[firstWord] ?? KNOWN_BRANDS.find((b) => name.startsWith(b)) ?? store.brands[0] ?? seller;
  const stock = i % 17 === 5 ? 0 : i % 9 === 3 ? between(rand, 2, 9) : between(rand, 14, 240);
  const created = isoDaysAgo(between(rand, 2, 300));
  return {
    id: slugify(name),
    name,
    storeId: store.id,
    seller,
    categorySlug: CATEGORIES[categoryIdx].slug,
    kind,
    brand,
    price: price * 100,
    compareAt: compare ? compare * 100 : undefined,
    rating,
    reviewCount: reviews,
    imgLabel: `product shot · ${img}`,
    stock,
    sku: `${store.initials.replace("&", "")}-${String(1000 + i * 7)}`,
    productType: "Physical",
    approval: "Approved",
    requestKind: "new",
    isPublished: true,
    isFeatured: i % 7 === 0,
    createdAt: created,
    updatedAt: isoDaysAgo(between(rand, 0, 30), between(rand, 8, 18), between(rand, 0, 59)),
    sold: Math.round(reviews * (1.4 + rand())),
    wishlisted: Math.round(reviews * 0.18),
    description: describe(name, seller, kind),
    variants: variantsFor(categoryIdx, kind),
    rank: i,
  } satisfies Product;
});

const MF = STORE_BY_NAME.get("Marlow & Finch")!;
const vendorHub: Product[] = MF_RAW.map(([num, name, type, price, stock, approval, published], i) => {
  const isDigital = type === "Digital";
  const kind = isDigital ? "Digital downloads" : /notebook|calendar|sketchbook|planner/i.test(name) ? "Notebooks" : /print/i.test(name) ? "Prints" : "Planners";
  const homeKind = /mug|plate|servers|board|napkins|coffee/i.test(name) ? "Tableware" : /lamp|candle|throw/i.test(name) ? "Home decor" : null;
  const reviews = between(rand, 12, 220);
  return {
    id: `mf-${num}`,
    name,
    storeId: MF.id,
    seller: MF.name,
    categorySlug: homeKind ? CATEGORIES[6].slug : CATEGORIES[7].slug,
    kind: homeKind ?? kind,
    brand: "Marlow & Finch",
    price: price * 100,
    compareAt: i % 6 === 2 ? Math.round(price * 1.25) * 100 : undefined,
    rating: Math.round((4.2 + rand() * 0.8) * 10) / 10,
    reviewCount: reviews,
    imgLabel: `product shot · ${name.split(/[,(—]/)[0].toLowerCase().trim()}`,
    stock: isDigital ? null : stock,
    sku: `MF-${num}`,
    productType: type,
    approval,
    requestKind: i % 5 === 3 ? "update" : "new",
    denyReason: approval === "Denied" ? "Images show a third-party logo. Replace the main photo and resubmit." : undefined,
    isPublished: published,
    isFeatured: false,
    createdAt: isoDaysAgo(400 - num + 10),
    updatedAt: isoDaysAgo(between(rand, 0, 20), between(rand, 8, 18), between(rand, 0, 59)),
    sold: Math.round(reviews * (1.6 + rand())),
    wishlisted: Math.round(reviews * 0.3),
    description: describe(name, MF.name, kind),
    variants: /mug/i.test(name) ? [{ name: "Glaze", values: ["Sage", "Oat", "Speckled"] }] : [],
    rank: 100 + i,
  } satisfies Product;
});

// A few pending/denied requests from other vendors for the admin approval queues.
const REQUESTS: [string, string, number, string, "Pending" | "Denied", "new" | "update", string?][] = [
  ["Linen Bias-Cut Slip Dress", "Maison Lune", 118, "dress", "Pending", "new"],
  ["Wireless Charging Pad, 15 W", "Volt Supply", 39, "cable", "Pending", "new"],
  ["Retinol Night Cream, 50 ml", "Verde Botanics", 44, "lotion", "Pending", "update"],
  ["Trail Running Vest, 5 L", "Stride Supply", 85, "running shoes", "Pending", "new"],
  ["Ceramic Table Lamp, Moss", "Copperline Home", 112, "night light", "Pending", "update"],
  ["Replica Designer Sunglasses", "Hour & Hand", 29, "sunglasses", "Denied", "new", "Listing appears to be a counterfeit of a protected brand."],
  ["Kids’ Wool Beanie, 2 pk", "Little Sprout", 22, "jacket", "Pending", "new"],
  ["Noise-Cancelling Earbuds, Gen 2", "Northwind Audio", 179, "earbuds", "Pending", "update"],
];

const requests: Product[] = REQUESTS.map(([name, seller, price, img, approval, kindReq, reason], i) => {
  const base = storefront.find((p) => p.imgLabel.endsWith(img))!;
  const store = STORE_BY_NAME.get(seller)!;
  return {
    ...base,
    id: `req-${slugify(name)}`,
    name,
    storeId: store.id,
    seller,
    price: price * 100,
    compareAt: undefined,
    rating: 0,
    reviewCount: 0,
    sold: 0,
    wishlisted: 0,
    sku: `${store.initials.replace("&", "")}-R${200 + i}`,
    approval,
    requestKind: kindReq,
    denyReason: reason,
    isPublished: false,
    isFeatured: false,
    createdAt: isoDaysAgo(i + 1, 9 + i, 12),
    updatedAt: isoDaysAgo(i, 9 + i, 12),
    description: describe(name, seller, base.kind),
    rank: 200 + i,
  };
});

export const PRODUCTS: Product[] = [...storefront, ...vendorHub, ...requests];

/** Home page merchandising, by storefront product index (from the Home design). */
export const MERCH = {
  flash: [[7, 72], [19, 58], [28, 81], [2, 44], [8, 63]] as [number, number][],
  featured: [10, 24, 4, 18, 1, 15, 20, 26, 12, 35],
  featuredDeals: [25, 21, 32, 37],
  latest: [23, 26, 13, 33, 29, 39, 22, 17],
  arrivals: [0, 35, 27, 16],
  best: [12, 10, 28, 20, 9, 40],
  top: [18, 24, 4, 23, 33, 36],
  dealOfDay: 42,
  rails: [["Women's Fashion", "From 340 boutiques", 0], ["Phones & Gadgets", "Authorized resellers", 6], ["Health & Beauty", "Clean & clinical", 12], ["Electronics", "Free 2-day delivery", 18], ["Home & Kitchen", "Makers & studios", 24], ["Men's Fashion", "Everyday essentials", 30], ["Kid's Fashion", "Organic & durable", 36]] as [string, string, number][],
  brands: ["Sony", "Samsung", "Apple", "Dyson", "Le Creuset", "Levi’s", "Seiko", "Anker"],
};

export const STOREFRONT_PRODUCTS = storefront;
