// LocalPro — Local Services Marketplace (Cloudflare Worker)
// English-only marketplace for an international audience.
// Persistence: Cloudflare KV binding `LOCALPRO_KV` when available,
// otherwise graceful in-memory fallback (resets on cold start).
// No secrets are hardcoded. Visitor data is scoped by a client token.

const SUPPORT_URL = "https://nowpayments.io/donation/supportnovaforge";

const CATEGORIES = [
  { id: "home-repair", name: "Home Repair", icon: "🔧" },
  { id: "cleaning", name: "Cleaning", icon: "🧹" },
  { id: "beauty", name: "Beauty & Wellness", icon: "💅" },
  { id: "tutoring", name: "Tutoring", icon: "📚" },
  { id: "moving", name: "Moving & Delivery", icon: "🚚" },
  { id: "photography", name: "Photography", icon: "📷" },
  { id: "tech", name: "Tech Support", icon: "💻" },
  { id: "fitness", name: "Fitness", icon: "🏋️" },
  { id: "pets", name: "Pet Care", icon: "🐾" },
  { id: "events", name: "Events", icon: "🎉" },
];

const CITIES = ["New York", "London", "Toronto", "Sydney", "Berlin", "Dubai"];

// 12 demo listings — always clearly labelled "Demo" in the UI.
const DEMO_PROS = [
  { id: "demo-1", demo: true, name: "Mike's Home Repair", category: "home-repair", city: "New York", rating: 4.9, reviews: 312, verified: true, sameDay: true, years: 12, jobs: 1400, priceFrom: 65, blurb: "Plumbing, leaks, drywall and small renovations done right the first time.", tags: ["plumbing", "leak", "pipe", "faucet", "drywall", "handyman"], packages: [{ name: "Quick Fix (1h)", price: 65, desc: "One small repair, parts not included" }, { name: "Half Day (4h)", price: 220, desc: "Multiple repairs in one visit" }, { name: "Full Renovation Consult", price: 90, desc: "On-site plan + written quote" }] },
  { id: "demo-2", demo: true, name: "SparkleClean Co.", category: "cleaning", city: "London", rating: 4.8, reviews: 540, verified: true, sameDay: true, years: 6, jobs: 3200, priceFrom: 45, blurb: "Deep cleaning, end-of-tenancy and regular home cleaning with eco products.", tags: ["clean", "deep clean", "apartment", "move out", "kitchen"], packages: [{ name: "Studio Clean", price: 45, desc: "Up to 2 hours, supplies included" }, { name: "Deep Clean 2BR", price: 120, desc: "Full deep clean, oven included" }, { name: "End of Tenancy", price: 180, desc: "Deposit-back guarantee clean" }] },
  { id: "demo-3", demo: true, name: "Glow Studio by Ana", category: "beauty", city: "Toronto", rating: 5.0, reviews: 198, verified: true, sameDay: false, years: 8, jobs: 950, priceFrom: 40, blurb: "Hair, nails and makeup at your home or in studio. Bridal specialist.", tags: ["hair", "nails", "makeup", "bridal", "beauty"], packages: [{ name: "Haircut & Style", price: 55, desc: "Wash, cut and blowout" }, { name: "Gel Nails", price: 40, desc: "Manicure with gel polish" }, { name: "Bridal Makeup", price: 150, desc: "Trial included" }] },
  { id: "demo-4", demo: true, name: "MathMentor — Dr. Lee", category: "tutoring", city: "Sydney", rating: 4.9, reviews: 421, verified: true, sameDay: false, years: 15, jobs: 2100, priceFrom: 35, blurb: "Math and physics tutoring for school and university, online or in person.", tags: ["math", "physics", "exam", "school", "tutor", "algebra"], packages: [{ name: "Single Lesson (1h)", price: 35, desc: "One focused session" }, { name: "Exam Prep Pack (5h)", price: 150, desc: "Past papers + strategy" }, { name: "Monthly Plan", price: 240, desc: "8 lessons + homework support" }] },
  { id: "demo-5", demo: true, name: "SwiftMove Logistics", category: "moving", city: "Berlin", rating: 4.7, reviews: 689, verified: true, sameDay: true, years: 9, jobs: 4800, priceFrom: 80, blurb: "Apartment moves, furniture delivery and packing with insured vans.", tags: ["move", "moving", "furniture", "delivery", "van", "packing"], packages: [{ name: "Single Item Delivery", price: 80, desc: "Sofa, fridge, wardrobe…" }, { name: "Studio Move", price: 260, desc: "2 movers + van, 3 hours" }, { name: "Family Home Move", price: 590, desc: "3 movers + truck, full day" }] },
  { id: "demo-6", demo: true, name: "Lens & Light — Sara", category: "photography", city: "Dubai", rating: 4.9, reviews: 167, verified: true, sameDay: false, years: 7, jobs: 620, priceFrom: 120, blurb: "Portraits, events and product photography with 48h edited delivery.", tags: ["photo", "portrait", "event", "product", "wedding"], packages: [{ name: "Portrait Session", price: 120, desc: "1h, 15 edited photos" }, { name: "Event Coverage", price: 350, desc: "Up to 4 hours" }, { name: "Product Shoot", price: 200, desc: "20 products, studio light" }] },
  { id: "demo-7", demo: true, name: "FixMyPC Tech Support", category: "tech", city: "New York", rating: 4.8, reviews: 905, verified: true, sameDay: true, years: 10, jobs: 5600, priceFrom: 50, blurb: "Laptop repair, Wi-Fi setup, data recovery and smart-home installation.", tags: ["computer", "laptop", "wifi", "virus", "phone", "screen"], packages: [{ name: "Remote Fix (1h)", price: 50, desc: "Software issues solved online" }, { name: "On-Site Visit", price: 95, desc: "Hardware + network help" }, { name: "Smart Home Setup", price: 180, desc: "Lights, cameras, voice" }] },
  { id: "demo-8", demo: true, name: "FitWithTom Coaching", category: "fitness", city: "London", rating: 4.9, reviews: 274, verified: true, sameDay: false, years: 11, jobs: 1300, priceFrom: 45, blurb: "Personal training and nutrition plans, at home, park or online.", tags: ["fitness", "trainer", "weight", "muscle", "nutrition", "yoga"], packages: [{ name: "PT Session (1h)", price: 45, desc: "Tailored workout" }, { name: "8-Session Pack", price: 320, desc: "Save 11% + meal plan" }, { name: "Online Coaching /mo", price: 99, desc: "Program + weekly check-in" }] },
  { id: "demo-9", demo: true, name: "HappyPaws Pet Care", category: "pets", city: "Toronto", rating: 5.0, reviews: 358, verified: true, sameDay: true, years: 5, jobs: 1900, priceFrom: 25, blurb: "Dog walking, pet sitting and grooming by certified animal lovers.", tags: ["dog", "cat", "pet", "walk", "sitting", "grooming"], packages: [{ name: "Dog Walk (1h)", price: 25, desc: "GPS-tracked walk" }, { name: "Pet Sitting /day", price: 55, desc: "Feeding, play, updates" }, { name: "Full Grooming", price: 70, desc: "Bath, cut, nails" }] },
  { id: "demo-10", demo: true, name: "PartyPro Events", category: "events", city: "Sydney", rating: 4.7, reviews: 143, verified: false, sameDay: false, years: 6, jobs: 410, priceFrom: 150, blurb: "DJs, decorators and event staff for birthdays, weddings and corporate days.", tags: ["party", "dj", "wedding", "birthday", "event", "decor"], packages: [{ name: "DJ (4h)", price: 300, desc: "Sound + lights included" }, { name: "Decoration Package", price: 150, desc: "Theme setup for 50 guests" }, { name: "Full Event Team", price: 800, desc: "DJ, decor, staff, cleanup" }] },
  { id: "demo-11", demo: true, name: "Berlin Handwerk Duo", category: "home-repair", city: "Berlin", rating: 4.8, reviews: 229, verified: true, sameDay: false, years: 14, jobs: 1750, priceFrom: 55, blurb: "Painting, flooring and furniture assembly with German precision.", tags: ["paint", "floor", "furniture", "assembly", "renovation", "ikea"], packages: [{ name: "Furniture Assembly", price: 55, desc: "Per item, tools included" }, { name: "Room Painting", price: 240, desc: "Walls + ceiling, 1 room" }, { name: "Flooring /m²", price: 38, desc: "Laminate or vinyl" }] },
  { id: "demo-12", demo: true, name: "Dubai Shine Cleaning", category: "cleaning", city: "Dubai", rating: 4.9, reviews: 812, verified: true, sameDay: true, years: 7, jobs: 6100, priceFrom: 30, blurb: "Villa and apartment cleaning, sofa shampooing and AC filter service.", tags: ["clean", "villa", "sofa", "ac", "apartment"], packages: [{ name: "Apartment Clean", price: 30, desc: "2 hours, 1 cleaner" }, { name: "Villa Deep Clean", price: 160, desc: "Full team, full day" }, { name: "Sofa Shampooing", price: 65, desc: "Up to 5 seats" }] },
];

const PLANS = [
  { name: "Free", price: 0, commission: 15, features: ["Publish 1 listing", "Receive bookings & messages", "Standard search placement"] },
  { name: "Pro", price: 19, commission: 10, features: ["Unlimited listings", "Verified badge", "Priority placement", "Earnings analytics"] },
  { name: "Featured", price: 49, commission: 8, features: ["Everything in Pro", "Homepage featured slot", "Same-day badge", "Dedicated support"] },
];

// ---------- storage (KV with in-memory fallback) ----------
let memoryState = null;
const emptyState = () => ({ listings: [], bookings: {}, favorites: {}, messages: {} });

async function loadState(env) {
  if (env && env.LOCALPRO_KV) {
    try {
      const raw = await env.LOCALPRO_KV.get("state:v1");
      if (raw) return { ...emptyState(), ...JSON.parse(raw) };
    } catch (e) { /* fall through to memory */ }
  }
  if (!memoryState) memoryState = emptyState();
  return memoryState;
}

async function saveState(env, state) {
  memoryState = state;
  if (env && env.LOCALPRO_KV) {
    try { await env.LOCALPRO_KV.put("state:v1", JSON.stringify(state)); } catch (e) { /* keep memory copy */ }
  }
}

// ---------- helpers ----------
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

const clean = (v, max = 300) => String(v ?? "").trim().slice(0, max);
const validToken = (t) => /^[A-Za-z0-9_-]{8,80}$/.test(t || "");
const code = () => "LP-" + Math.random().toString(36).slice(2, 6).toUpperCase() + "-" + Math.floor(1000 + Math.random() * 9000);

function allPros(state) {
  return [...state.listings, ...DEMO_PROS];
}

async function handleApi(request, env, url) {
  const path = url.pathname;

  if (path === "/api/health") return json({ ok: true, app: "LocalPro", kv: !!(env && env.LOCALPRO_KV) });

  if (path === "/api/marketplace" && request.method === "GET") {
    const state = await loadState(env);
    return json({ categories: CATEGORIES, cities: CITIES, plans: PLANS, pros: allPros(state), supportUrl: SUPPORT_URL });
  }

  if (path === "/api/bookings" && request.method === "GET") {
    const token = url.searchParams.get("token") || "";
    if (!validToken(token)) return json({ error: "Invalid token" }, 400);
    const state = await loadState(env);
    return json({ bookings: state.bookings[token] || [] });
  }

  if (path === "/api/bookings" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const token = clean(body.token, 80);
    if (!validToken(token)) return json({ error: "Invalid token" }, 400);
    const state = await loadState(env);
    const pro = allPros(state).find((p) => p.id === body.proId);
    if (!pro) return json({ error: "Pro not found" }, 404);
    const pkg = (pro.packages || []).find((p) => p.name === body.package) || (pro.packages || [])[0];
    if (!pkg) return json({ error: "Package not found" }, 400);
    const booking = {
      code: code(), proId: pro.id, proName: pro.name, demo: !!pro.demo,
      package: pkg.name, price: pkg.price, city: pro.city,
      date: clean(body.date, 20), time: clean(body.time, 10),
      urgent: !!body.urgent, name: clean(body.name, 80), note: clean(body.note, 500),
      status: "confirmed", createdAt: new Date().toISOString(),
    };
    if (!booking.date || !booking.time || !booking.name) return json({ error: "Name, date and time are required" }, 400);
    state.bookings[token] = [booking, ...(state.bookings[token] || [])];
    await saveState(env, state);
    return json({ booking }, 201);
  }

  if (path.startsWith("/api/bookings/") && request.method === "DELETE") {
    const token = url.searchParams.get("token") || "";
    if (!validToken(token)) return json({ error: "Invalid token" }, 400);
    const bookingCode = decodeURIComponent(path.slice("/api/bookings/".length));
    const state = await loadState(env);
    const list = state.bookings[token] || [];
    const found = list.find((b) => b.code === bookingCode);
    if (!found) return json({ error: "Booking not found" }, 404);
    found.status = "cancelled";
    await saveState(env, state);
    return json({ booking: found });
  }

  if (path === "/api/favorites" && request.method === "GET") {
    const token = url.searchParams.get("token") || "";
    if (!validToken(token)) return json({ error: "Invalid token" }, 400);
    const state = await loadState(env);
    return json({ favorites: state.favorites[token] || [] });
  }

  if (path === "/api/favorites" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const token = clean(body.token, 80);
    if (!validToken(token)) return json({ error: "Invalid token" }, 400);
    const state = await loadState(env);
    const set = new Set(state.favorites[token] || []);
    if (set.has(body.proId)) set.delete(body.proId); else set.add(body.proId);
    state.favorites[token] = [...set];
    await saveState(env, state);
    return json({ favorites: state.favorites[token] });
  }

  if (path === "/api/messages" && request.method === "GET") {
    const token = url.searchParams.get("token") || "";
    if (!validToken(token)) return json({ error: "Invalid token" }, 400);
    const state = await loadState(env);
    return json({ messages: state.messages[token] || [] });
  }

  if (path === "/api/messages" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const token = clean(body.token, 80);
    if (!validToken(token)) return json({ error: "Invalid token" }, 400);
    const text = clean(body.text, 1000);
    if (!text) return json({ error: "Message is empty" }, 400);
    const state = await loadState(env);
    const pro = allPros(state).find((p) => p.id === body.proId);
    if (!pro) return json({ error: "Pro not found" }, 404);
    const now = new Date().toISOString();
    const mine = { proId: pro.id, proName: pro.name, from: "you", text, at: now };
    const reply = {
      proId: pro.id, proName: pro.name, from: "pro", demo: true, at: now,
      text: pro.demo
        ? `Hi! Thanks for your message. (Demo auto-reply — ${pro.name} is a demo listing, so no real pro will see this.)`
        : `Hi! Thanks for reaching out to ${pro.name}. We'll get back to you shortly. (Auto-reply)`,
    };
    state.messages[token] = [...(state.messages[token] || []), mine, reply];
    await saveState(env, state);
    return json({ messages: [mine, reply] }, 201);
  }

  if (path === "/api/listings" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const name = clean(body.name, 80);
    const category = CATEGORIES.some((c) => c.id === body.category) ? body.category : null;
    const city = CITIES.includes(body.city) ? body.city : clean(body.city, 40);
    const price = Math.max(1, Math.min(100000, Number(body.price) || 0));
    if (!name || !category || !city || !price) return json({ error: "Name, category, city and price are required" }, 400);
    const state = await loadState(env);
    const listing = {
      id: "pro-" + Math.random().toString(36).slice(2, 10), demo: false,
      name, category, city, rating: 5.0, reviews: 0, verified: false,
      sameDay: !!body.sameDay, years: Math.max(0, Math.min(60, Number(body.years) || 0)),
      jobs: 0, priceFrom: price,
      blurb: clean(body.blurb, 300) || "New professional on LocalPro.",
      tags: clean(body.tags, 200).toLowerCase().split(/[,\s]+/).filter(Boolean).slice(0, 12),
      packages: [{ name: clean(body.packageName, 60) || "Standard Service", price, desc: clean(body.packageDesc, 160) || "Book this service" }],
      createdAt: new Date().toISOString(),
    };
    state.listings = [listing, ...state.listings].slice(0, 500);
    await saveState(env, state);
    return json({ listing }, 201);
  }

  return json({ error: "Not found" }, 404);
}



// ---------- SEO data & landing pages ----------
const SITE = "https://localpro.ghost-30-mi.workers.dev";
const slugify = (v) => v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const escHtml = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const SERVICE_SEO = {
  "home-repair": { intro: "From a leaking kitchen sink to drywall patches, painting and furniture assembly, home repair pros fix the small jobs that pile up — without you buying tools or watching a dozen videos.", tasks: ["Plumbing leaks, faucets and blocked drains", "Drywall repair, painting and tiling touch-ups", "Furniture assembly and wall mounting", "Door, lock and window fixes", "Small renovations and flooring"], price: "$50–$95 per hour", priceNote: "A one-hour quick fix often starts around $55–$65; half-day multi-repair visits are commonly $200–$260. Parts are usually extra." },
  "cleaning": { intro: "Professional cleaners for regular home cleaning, deep cleans and end-of-tenancy cleans, with supplies included and eco products on request.", tasks: ["Regular weekly or fortnightly home cleaning", "Deep cleaning of kitchens and bathrooms", "End-of-tenancy / move-out cleaning", "Oven, fridge and window cleaning", "Sofa and carpet shampooing"], price: "$30–$60 per visit for small homes", priceNote: "Studio cleans often start near $30–$45; a two-bedroom deep clean is commonly $110–$160 and end-of-tenancy cleans $160–$220." },
  "beauty": { intro: "Hair, nails, makeup and wellness treatments at home or in studio — including bridal specialists who bring everything to you on the big day.", tasks: ["Haircuts, styling and colour", "Manicures, pedicures and gel nails", "Bridal and event makeup", "Facials and skincare treatments", "Massage and wellness sessions"], price: "$40–$70 for most single treatments", priceNote: "Gel nails often start around $40 and a haircut with styling near $55; bridal makeup with a trial is commonly $130–$180." },
  "tutoring": { intro: "One-to-one tutoring for school, university and adult learners — maths, physics, languages and exam preparation, online or in person.", tasks: ["Maths and physics from school to university", "Exam preparation and past-paper practice", "Language lessons and conversation practice", "Homework support and study skills", "Coding and computer science basics"], price: "$30–$55 per hour", priceNote: "A single lesson often starts around $35; five-hour exam-prep packs are commonly $140–$190 and monthly plans $220–$280." },
  "moving": { intro: "Insured movers and delivery pros for apartment moves, single-item furniture delivery and packing help, with vans sized to your job.", tasks: ["Studio and family home moves", "Single-item furniture and appliance delivery", "Packing and unpacking help", "Office relocations", "Junk removal and donation drop-offs"], price: "$80–$150 for single-item delivery", priceNote: "A studio move with two movers and a van commonly runs $240–$320; full family-home moves are often $550–$750 depending on distance and stairs." },
  "photography": { intro: "Portrait, event and product photographers with edited photos delivered fast — for families, weddings, brands and online shops.", tasks: ["Portrait and family sessions", "Wedding and event coverage", "Product photography for e-commerce", "Real-estate and interior photos", "Corporate headshots"], price: "$110–$180 for a portrait session", priceNote: "A one-hour portrait session with edited photos often starts near $120; half-day event coverage is commonly $320–$450." },
  "tech": { intro: "Tech support pros who fix laptops, set up Wi-Fi, recover data and install smart-home gear — remotely or at your door.", tasks: ["Laptop and computer repair", "Wi-Fi and home network setup", "Virus removal and data recovery", "Phone screen and battery replacement", "Smart-home lights, cameras and voice setup"], price: "$45–$95 per visit", priceNote: "Remote fixes often start around $50 per hour; on-site visits are commonly $85–$120 and full smart-home setups $160–$220." },
  "fitness": { intro: "Certified personal trainers and coaches for strength, weight loss, yoga and nutrition — at home, in the park or online.", tasks: ["Personal training and strength coaching", "Weight-loss and nutrition plans", "Yoga and mobility sessions", "Online coaching with weekly check-ins", "Running and endurance plans"], price: "$40–$65 per session", priceNote: "Single PT sessions often start near $45; eight-session packs are commonly $300–$380 and online coaching around $90–$120 per month." },
  "pets": { intro: "Trusted pet sitters, dog walkers and groomers who send photo updates, so your pets are cared for like family while you are away.", tasks: ["GPS-tracked dog walking", "Pet sitting and overnight stays", "Feeding, play and medication visits", "Bathing, haircuts and nail trimming", "Puppy socialisation visits"], price: "$20–$35 per dog walk", priceNote: "An hour-long dog walk often starts around $25; pet sitting is commonly $45–$65 per day and full grooming $60–$85." },
  "events": { intro: "DJs, decorators and event staff for birthdays, weddings and corporate days — sound, lights, themes and cleanup handled for you.", tasks: ["DJs with sound and lighting", "Theme decoration and balloon setups", "Event hosts, bartenders and staff", "Photo booths and entertainment", "Setup and next-day cleanup"], price: "$150–$350 for decoration or DJ packages", priceNote: "Decoration packages often start near $150 and a four-hour DJ set around $300; full event teams commonly run $700–$950." },
};

const CITY_SEO = [
  { name: "New York", intro: "New York apartments are small, busy and full of character — and LocalPro pros know walk-ups, co-op rules and tight schedules. Book same-day help for leaks, deep cleans, tech fixes and moves across the five boroughs.", areas: "Manhattan, Brooklyn, Queens, the Bronx and Staten Island", note: "Prices in New York tend to sit at the higher end of our estimates, especially for same-day and weekend bookings." },
  { name: "London", intro: "From Victorian terraces to new-build flats, London homes need pros who show up on time and work cleanly. Find cleaners, handymen, tutors and trainers across the capital, with end-of-tenancy cleans a local speciality.", areas: "Central, North, South, East and West London", note: "End-of-tenancy cleaning is in high demand in London; booking a few days ahead usually secures better slots and prices." },
  { name: "Toronto", intro: "Toronto condos and houses alike benefit from reliable local help — beauty pros who come to you, pet care for long workdays, and handymen for condo-friendly repairs.", areas: "Downtown, North York, Scarborough, Etobicoke and the GTA", note: "Winter bookings for indoor services (cleaning, tutoring, fitness) fill quickly in Toronto; same-day options are marked on each listing." },
  { name: "Sydney", intro: "Sydney living means harbour views, rental inspections and busy weekends. LocalPro connects you with tutors, event pros, cleaners and handymen who know local expectations.", areas: "the CBD, Inner West, North Shore, Eastern Suburbs and Western Sydney", note: "Bond cleans (end-of-lease cleaning) are a Sydney staple — look for deposit-back style packages and book before inspection week." },
  { name: "Berlin", intro: "Berlin flats, Altbau charm and IKEA furniture: local Handwerk pros handle painting, flooring, assembly and moves with precision, plus cleaning and tech help across the city.", areas: "Mitte, Kreuzberg, Prenzlauer Berg, Charlottenburg and Neukölln", note: "Furniture assembly and room painting are among the most-booked services in Berlin, often at prices below other major capitals." },
  { name: "Dubai", intro: "Dubai villas and apartments need regular care in the heat — deep cleaning, AC filter service, sofa shampooing and photography for events and brands, all bookable in minutes.", areas: "Downtown, Dubai Marina, JLT, Business Bay and Palm Jumeirah", note: "Cleaning prices in Dubai are often lower than in other cities on LocalPro, while premium villa services sit at the top of the range." },
];

const HOME_FAQS = [
  ["How does booking on LocalPro work?", "Search by service and city, compare ratings and transparent USD packages, pick a date and time, and confirm. You get a booking code instantly and can message the pro before they arrive."],
  ["Are the pros on LocalPro real?", "Listings marked Demo are sample pros shown to demonstrate the marketplace. Real professionals who join through Become a Pro publish live listings instantly, without the Demo badge."],
  ["How much does it cost to book a pro?", "Each pro shows package prices in USD before you book. Typical estimates range from about $25 for a dog walk to $300 or more for event services; the exact price is the package you choose."],
  ["Can I get same-day service?", "Many pros offer same-day or urgent booking. Use the Same-day only filter on the homepage and tick the urgent option when booking."],
];

const HOME_JSONLD = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "name": "LocalPro", "url": SITE + "/", "description": "Local services marketplace to find and book trusted local pros — home repair, cleaning, beauty, tutoring, moving and more." },
    { "@type": "Organization", "name": "LocalPro", "url": SITE + "/", "logo": SITE + "/og.svg", "description": "LocalPro is an independent local services marketplace connecting customers with local professionals in New York, London, Toronto, Sydney, Berlin and Dubai." },
    { "@type": "FAQPage", "mainEntity": HOME_FAQS.map(([q, a]) => ({ "@type": "Question", "name": q, "acceptedAnswer": { "@type": "Answer", "text": a } })) },
  ],
});

const FOOTER_LINKS = `<nav class="seo-links" aria-label="Services and cities">
  <div><b style="color:var(--text)">Services</b><br>${CATEGORIES.map((c) => `<a href="/services/${c.id}">${escHtml(c.name)}</a>`).join(" · ")}</div>
  <div style="margin-top:10px"><b style="color:var(--text)">Cities</b><br>${CITIES.map((c) => `<a href="/cities/${slugify(c)}">${escHtml(c)}</a>`).join(" · ")}</div>
</nav>`;

function seoLanding({ title, description, path, h1, intro, bodyHtml, faqs }) {
  const canonical = SITE + path;
  const faqLd = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "name": title, "url": canonical, "description": description, "isPartOf": { "@type": "WebSite", "name": "LocalPro", "url": SITE + "/" } },
      { "@type": "FAQPage", "mainEntity": faqs.map(([q, a]) => ({ "@type": "Question", "name": q, "acceptedAnswer": { "@type": "Answer", "text": a } })) },
      { "@type": "BreadcrumbList", "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "LocalPro", "item": SITE + "/" },
        { "@type": "ListItem", "position": 2, "name": h1, "item": canonical },
      ] },
    ],
  });
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escHtml(title)}</title>
<meta name="description" content="${escHtml(description)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website">
<meta property="og:url" content="${canonical}">
<meta property="og:title" content="${escHtml(title)}">
<meta property="og:description" content="${escHtml(description)}">
<meta property="og:image" content="${SITE}/og.svg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escHtml(title)}">
<meta name="twitter:description" content="${escHtml(description)}">
<meta name="twitter:image" content="${SITE}/og.svg">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🛠️</text></svg>">
<script type="application/ld+json">${faqLd}</script>
<style>
body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;background:#0b1020;color:#eef1ff;margin:0;line-height:1.65}
a{color:#00d4a6}header,main,footer{max-width:880px;margin:auto;padding:20px}
.logo{font-size:24px;font-weight:800;color:#eef1ff;text-decoration:none}.logo span{color:#00d4a6}
h1{font-size:clamp(30px,5vw,46px);line-height:1.15}h2{margin-top:36px}
.muted{color:#a7b0d8}.card{background:#151b33;border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:20px;margin:18px 0}
.btn{display:inline-block;background:linear-gradient(135deg,#00b98c,#00d4a6);color:#04231b;font-weight:700;padding:12px 20px;border-radius:12px;text-decoration:none}
.links{line-height:2.1}footer{border-top:1px solid rgba(255,255,255,.1);color:#a7b0d8}
</style>
</head>
<body>
<header><a class="logo" href="/">Local<span>Pro</span> 🛠️</a></header>
<main>
<p class="muted"><a href="/">Home</a> › ${escHtml(h1)}</p>
<h1>${escHtml(h1)}</h1>
<p>${escHtml(intro)}</p>
${bodyHtml}
<h2>Frequently asked questions</h2>
${faqs.map(([q, a]) => `<div class="card"><h3>${escHtml(q)}</h3><p class="muted">${escHtml(a)}</p></div>`).join("\n")}
<p><a class="btn" href="/">Search pros on LocalPro</a></p>
<p class="muted">Honesty note: listings marked <b>Demo</b> on LocalPro are sample pros shown to demonstrate the marketplace. Real pros who join publish live listings instantly, and demo bookings take no payment.</p>
</main>
<footer>${FOOTER_LINKS}<p>© LocalPro — Local Services Marketplace</p></footer>
</body>
</html>`;
}

function servicePage(cat) {
  const seo = SERVICE_SEO[cat.id];
  const related = CATEGORIES.filter((c) => c.id !== cat.id).slice(0, 5);
  const faqs = [
    [`How much do ${cat.name.toLowerCase()} pros cost on LocalPro?`, `Typical estimate: ${seo.price}. ${seo.priceNote} These are estimates — the exact USD price is the package shown on each pro listing before you book.`],
    [`How do I book a ${cat.name.toLowerCase()} pro?`, "Open the LocalPro homepage, choose the category, compare ratings and packages, then pick a date and time. You receive a booking code instantly and can message the pro first."],
    ["Are these listings real professionals?", "Listings marked Demo are samples demonstrating the marketplace. Real pros who join through Become a Pro appear as live listings without the Demo badge."],
  ];
  const bodyHtml = `
<h2>What ${escHtml(cat.name.toLowerCase())} pros do</h2>
<ul>${seo.tasks.map((t) => `<li>${escHtml(t)}</li>`).join("")}</ul>
<h2>Typical prices (estimates)</h2>
<div class="card"><p><b>${escHtml(seo.price)}</b></p><p class="muted">${escHtml(seo.priceNote)} Prices are estimates in USD and vary by city, job size and urgency; each listing shows its exact package price before booking.</p></div>
<h2>How booking works</h2>
<ol>
<li>Search ${escHtml(cat.name.toLowerCase())} pros on the <a href="/">LocalPro homepage</a> and filter by city or same-day availability.</li>
<li>Compare ratings, reviews and transparent USD packages.</li>
<li>Pick a package, date and time — tick urgent for same-day if offered.</li>
<li>Confirm to get your booking code, then message the pro with any details.</li>
</ol>
<h2>Book ${escHtml(cat.name.toLowerCase())} pros in your city</h2>
<p class="links">${CITIES.map((c) => `<a href="/cities/${slugify(c)}">${escHtml(cat.name)} in ${escHtml(c)}</a>`).join(" · ")}</p>
<h2>Related services</h2>
<p class="links">${related.map((c) => `<a href="/services/${c.id}">${escHtml(c.name)}</a>`).join(" · ")}</p>`;
  return seoLanding({
    title: `${cat.name} Pros Near You — Book Online | LocalPro`,
    description: `Find and book trusted ${cat.name.toLowerCase()} pros near you on LocalPro. Typical prices ${seo.price} (estimates), real ratings, same-day options in New York, London, Toronto, Sydney, Berlin and Dubai.`,
    path: `/services/${cat.id}`,
    h1: `Book ${cat.name} Pros Near You`,
    intro: seo.intro,
    bodyHtml,
    faqs,
  });
}

function cityPage(city) {
  const faqs = [
    [`What local services can I book in ${city.name}?`, `Home repair, cleaning, beauty, tutoring, moving, photography, tech support, fitness, pet care and events — across ${city.areas}.`],
    [`How much do local pros cost in ${city.name}?`, `${city.note} Each listing shows exact USD package prices before you book, so there are no surprises.`],
    ["How does booking work?", "Search on the LocalPro homepage, filter by your city, compare ratings and packages, choose a date and time, and confirm to receive a booking code. Demo listings are labelled and take no payment."],
  ];
  const bodyHtml = `
<h2>Popular services in ${escHtml(city.name)}</h2>
<p class="links">${CATEGORIES.map((c) => `<a href="/services/${c.id}">${escHtml(c.name)} in ${escHtml(city.name)}</a>`).join(" · ")}</p>
<h2>Prices in ${escHtml(city.name)} (estimates)</h2>
<div class="card"><p class="muted">${escHtml(city.note)} As a guide, cleaning visits often start around $30–$60, home repair around $50–$95 per hour, and tutoring around $30–$55 per hour. These are estimates in USD; the exact price is the package on each pro listing.</p></div>
<h2>How booking works</h2>
<ol>
<li>Open the <a href="/">LocalPro homepage</a> and select ${escHtml(city.name)} in the city filter.</li>
<li>Compare pro ratings, reviews and transparent USD packages.</li>
<li>Choose a package, date and time — same-day and urgent options are marked.</li>
<li>Confirm for an instant booking code and message your pro.</li>
</ol>
<h2>LocalPro in other cities</h2>
<p class="links">${CITY_SEO.filter((c) => c.name !== city.name).map((c) => `<a href="/cities/${slugify(c.name)}">Local services in ${escHtml(c.name)}</a>`).join(" · ")}</p>`;
  return seoLanding({
    title: `Local Services in ${city.name} — Book Trusted Pros | LocalPro`,
    description: `Book trusted local pros in ${city.name} on LocalPro: home repair, cleaning, beauty, tutoring, moving and more across ${city.areas}. Transparent USD prices and same-day options.`,
    path: `/cities/${slugify(city.name)}`,
    h1: `Local Services in ${city.name}`,
    intro: city.intro,
    bodyHtml,
    faqs,
  });
}

const OG_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1020"/><stop offset="1" stop-color="#2a2a72"/></linearGradient></defs>
<rect width="1200" height="630" fill="url(#g)"/>
<text x="80" y="240" font-family="Arial, sans-serif" font-size="110" font-weight="bold" fill="#ffffff">Local<tspan fill="#00d4a6">Pro</tspan></text>
<text x="84" y="340" font-family="Arial, sans-serif" font-size="46" fill="#cdd5f5">Find &amp; book trusted local pros near you</text>
<text x="84" y="430" font-family="Arial, sans-serif" font-size="34" fill="#a7b0d8">Home repair · Cleaning · Beauty · Tutoring · Moving</text>
<rect x="80" y="500" width="520" height="14" rx="7" fill="#00d4a6"/>
</svg>`;

// ---------- HTML UI ----------
const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LocalPro — Find & Book Trusted Local Pros Near You</title>
<meta name="description" content="LocalPro is a local services marketplace: find and book trusted home repair, cleaning, beauty, tutoring, moving, photography and more pros in New York, London, Toronto, Sydney, Berlin and Dubai. Transparent USD prices, ratings and same-day booking.">
<meta name="keywords" content="local services, book a pro, home repair, cleaning service, handyman, tutor, marketplace">
<meta name="google-site-verification" content="Rxnd1tFTSJAGtPa2w8wWnQ_-AwQNELo5yg2QB1wfCX8">
<meta name="msvalidate.01" content="0EC6AF0E57FD66DB7C5A17086B345920">
<meta property="og:url" content="https://localpro.ghost-30-mi.workers.dev/">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:type" content="website">
<meta property="og:title" content="LocalPro — Local Services Marketplace">
<meta property="og:description" content="Find and book trusted local pros near you. Transparent prices, real ratings, same-day options.">
<meta property="og:image" content="https://localpro.ghost-30-mi.workers.dev/og.svg">
<meta name="twitter:title" content="LocalPro — Local Services Marketplace">
<meta name="twitter:description" content="Find and book trusted local pros near you.">
<meta name="twitter:image" content="https://localpro.ghost-30-mi.workers.dev/og.svg">
<link rel="canonical" href="https://localpro.ghost-30-mi.workers.dev/">
<meta name="robots" content="index, follow">
<script type="application/ld+json">${HOME_JSONLD}</script>
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🛠️</text></svg>">
<style>
:root{--bg:#0b1020;--card:#151b33;--card2:#1b2342;--text:#eef1ff;--muted:#a7b0d8;--accent:#6c5cff;--accent2:#00d4a6;--gold:#ffc94d;--danger:#ff6b7a;--radius:18px}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;background:radial-gradient(1000px 500px at 80% -10%,#2a2a72 0,transparent 60%),radial-gradient(800px 400px at 0 0,#063b33 0,transparent 55%),var(--bg);color:var(--text);min-height:100vh}
a{color:var(--accent2)}
header{position:sticky;top:0;z-index:20;backdrop-filter:blur(12px);background:rgba(11,16,32,.82);border-bottom:1px solid rgba(255,255,255,.08)}
.nav{max-width:1180px;margin:auto;display:flex;align-items:center;gap:14px;padding:14px 18px;flex-wrap:wrap}
.logo{font-size:24px;font-weight:800;letter-spacing:.3px}.logo span{color:var(--accent2)}
.nav .spacer{flex:1}
.btn{background:linear-gradient(135deg,var(--accent),#8a5cff);color:#fff;border:0;padding:11px 18px;border-radius:12px;font-weight:700;cursor:pointer;font-size:15px}
.btn:hover{filter:brightness(1.12)}
.btn.ghost{background:rgba(255,255,255,.08);color:var(--text)}
.btn.green{background:linear-gradient(135deg,#00b98c,var(--accent2));color:#04231b}
.btn.small{padding:8px 13px;font-size:14px}
.btn.danger{background:rgba(255,107,122,.16);color:var(--danger)}
.wrap{max-width:1180px;margin:auto;padding:26px 18px 70px}
.hero{text-align:center;padding:44px 10px 26px}
.hero h1{font-size:clamp(32px,5.4vw,56px);line-height:1.12}
.hero h1 em{font-style:normal;background:linear-gradient(90deg,var(--accent2),#7dd6ff,var(--accent));-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p{color:var(--muted);font-size:18px;margin:16px auto 26px;max-width:680px}
.searchbar{display:flex;gap:10px;max-width:820px;margin:auto;background:var(--card);padding:10px;border-radius:16px;border:1px solid rgba(255,255,255,.1);flex-wrap:wrap}
.searchbar input,.searchbar select{flex:1;min-width:150px;background:var(--card2);border:1px solid rgba(255,255,255,.1);color:var(--text);padding:13px 14px;border-radius:11px;font-size:16px}
.smart{max-width:820px;margin:14px auto 0;display:flex;gap:10px;flex-wrap:wrap}
.smart input{flex:1;min-width:220px;background:rgba(0,212,166,.08);border:1px dashed rgba(0,212,166,.45);color:var(--text);padding:13px 14px;border-radius:12px;font-size:15px}
.stats{display:flex;gap:26px;justify-content:center;margin-top:26px;flex-wrap:wrap;color:var(--muted)}
.stats b{color:var(--text);font-size:20px;display:block}
.chips{display:flex;gap:10px;flex-wrap:wrap;margin:26px 0 8px}
.chip{background:var(--card);border:1px solid rgba(255,255,255,.12);color:var(--text);padding:10px 15px;border-radius:999px;cursor:pointer;font-size:15px}
.chip.active{background:linear-gradient(135deg,var(--accent),#8a5cff);border-color:transparent;font-weight:700}
.toolbar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:14px 0 18px;color:var(--muted)}
.toolbar select{background:var(--card);color:var(--text);border:1px solid rgba(255,255,255,.12);padding:9px 11px;border-radius:10px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:18px}
.card{background:linear-gradient(180deg,var(--card2),var(--card));border:1px solid rgba(255,255,255,.09);border-radius:var(--radius);padding:20px;display:flex;flex-direction:column;gap:9px;transition:transform .15s,border-color .15s}
.card:hover{transform:translateY(-3px);border-color:rgba(124,92,255,.55)}
.card h3{font-size:19px}
.badges{display:flex;gap:6px;flex-wrap:wrap}
.badge{font-size:12px;font-weight:700;padding:3px 9px;border-radius:999px;background:rgba(255,255,255,.09);color:var(--muted)}
.badge.demo{background:rgba(255,201,77,.16);color:var(--gold)}
.badge.verified{background:rgba(0,212,166,.15);color:var(--accent2)}
.badge.sameday{background:rgba(124,92,255,.22);color:#c4b5fd}
.meta{color:var(--muted);font-size:14px}
.stars{color:var(--gold);font-weight:700}
.blurb{color:#cdd5f5;font-size:15px;line-height:1.5;flex:1}
.price{font-size:15px;color:var(--muted)}.price b{font-size:22px;color:var(--text)}
.row{display:flex;gap:9px;flex-wrap:wrap;align-items:center}
.fav{background:rgba(255,255,255,.08);border:0;color:var(--text);width:42px;height:42px;border-radius:12px;cursor:pointer;font-size:19px}
.fav.on{color:#ff5c7a;background:rgba(255,92,122,.15)}
section.block{margin-top:56px}
section.block h2{font-size:30px;margin-bottom:8px}
section.block .sub{color:var(--muted);margin-bottom:20px;max-width:720px;line-height:1.55}
.plans{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px}
.plan{background:var(--card);border:1px solid rgba(255,255,255,.1);border-radius:var(--radius);padding:24px}
.plan.hot{border-color:var(--accent2);box-shadow:0 0 0 1px var(--accent2) inset}
.plan .amt{font-size:34px;font-weight:800;margin:8px 0}
.plan ul{list-style:none;color:var(--muted);line-height:2}
.plan ul li:before{content:"✓ ";color:var(--accent2);font-weight:800}
.calc{background:var(--card);border:1px solid rgba(255,255,255,.1);border-radius:var(--radius);padding:24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;align-items:end}
label{font-size:14px;color:var(--muted);display:block;margin-bottom:7px}
input,select,textarea{width:100%;background:var(--card2);border:1px solid rgba(255,255,255,.13);color:var(--text);padding:12px 13px;border-radius:11px;font-size:15px;font-family:inherit}
.calc .out{font-size:17px;line-height:1.7}.calc .out b{color:var(--accent2);font-size:24px}
.modal{position:fixed;inset:0;background:rgba(4,6,16,.72);display:none;align-items:flex-start;justify-content:center;z-index:50;overflow:auto;padding:22px 12px}
.modal.open{display:flex}
.sheet{background:var(--card);border:1px solid rgba(255,255,255,.13);border-radius:20px;max-width:640px;width:100%;padding:26px;position:relative}
.sheet h2{font-size:25px;margin-bottom:6px}
.close{position:absolute;top:14px;right:14px;background:rgba(255,255,255,.09);border:0;color:var(--text);width:36px;height:36px;border-radius:10px;cursor:pointer;font-size:17px}
.pkg{border:1px solid rgba(255,255,255,.13);border-radius:14px;padding:15px;margin:11px 0;display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.pkg.sel{border-color:var(--accent2);background:rgba(0,212,166,.07)}
.pkg .grow{flex:1;min-width:180px}
.formgrid{display:grid;grid-template-columns:1fr 1fr;gap:13px;margin-top:14px}
@media(max-width:560px){.formgrid{grid-template-columns:1fr}}
.notice{background:rgba(0,212,166,.1);border:1px solid rgba(0,212,166,.4);color:#b8ffe9;padding:14px 16px;border-radius:13px;margin:14px 0;line-height:1.55}
.notice.warn{background:rgba(255,201,77,.1);border-color:rgba(255,201,77,.45);color:#ffe9b0}
.chat{max-height:300px;overflow:auto;display:flex;flex-direction:column;gap:9px;margin:14px 0}
.msg{max-width:85%;padding:11px 14px;border-radius:15px;line-height:1.5;font-size:15px}
.msg.you{align-self:flex-end;background:linear-gradient(135deg,var(--accent),#8a5cff)}
.msg.pro{align-self:flex-start;background:var(--card2)}
.booking{border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:15px;margin:11px 0;line-height:1.65}
.empty{color:var(--muted);text-align:center;padding:44px 10px;font-size:16px}
footer{border-top:1px solid rgba(255,255,255,.08);color:var(--muted);padding:30px 18px;text-align:center;line-height:1.8}
.toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%) translateY(80px);background:#101736;border:1px solid var(--accent2);color:var(--text);padding:13px 20px;border-radius:13px;z-index:80;transition:transform .25s;max-width:92vw;text-align:center}
.toast.show{transform:translateX(-50%) translateY(0)}
</style>
</head>
<body>
<header><div class="nav">
  <div class="logo">Local<span>Pro</span> 🛠️</div>
  <div class="spacer"></div>
  <button class="btn ghost small" onclick="openBookings()">📋 My bookings</button>
  <button class="btn ghost small" onclick="toggleFavs()" id="favBtn">❤️ Favorites</button>
  <button class="btn small" onclick="openJoin()">Become a Pro</button>
</div></header>

<div class="wrap">
  <div class="hero">
    <h1>Find &amp; book <em>trusted local pros</em><br>near you, in minutes.</h1>
    <p>Home repair, cleaning, beauty, tutoring, moving and more — transparent USD prices, real ratings, same-day options and secure booking.</p>
    <div class="searchbar">
      <input id="q" type="search" placeholder="What do you need? e.g. deep cleaning" oninput="render()">
      <select id="city" onchange="render()"><option value="">All cities</option></select>
      <button class="btn" onclick="render();document.getElementById('results').scrollIntoView({behavior:'smooth'})">Search</button>
    </div>
    <div class="smart">
      <input id="problem" placeholder="💡 Describe your problem — e.g. “my kitchen sink is leaking”">
      <button class="btn green" onclick="smartMatch()">Smart match</button>
    </div>
    <div class="stats">
      <div><b>10</b>service categories</div>
      <div><b>6</b>cities worldwide</div>
      <div><b>4.9★</b>average rating</div>
      <div><b>Same-day</b>booking options</div>
    </div>
  </div>

  <div class="chips" id="chips"></div>
  <div class="toolbar">
    <span id="count"></span><span class="spacer" style="flex:1"></span>
    <label style="margin:0">Sort
      <select id="sort" onchange="render()">
        <option value="rating">Top rated</option>
        <option value="priceAsc">Price: low to high</option>
        <option value="priceDesc">Price: high to low</option>
        <option value="reviews">Most reviews</option>
      </select></label>
    <label style="margin:0"><input type="checkbox" id="sameDayOnly" onchange="render()" style="width:auto"> Same-day only</label>
  </div>
  <div class="grid" id="results"></div>
  <p class="meta" style="margin-top:14px">Listings marked <b>Demo</b> are sample pros shown to demonstrate the marketplace. Real pros who join publish live listings instantly.</p>

  <section class="block" id="join">
    <h2>💼 Earn with LocalPro</h2>
    <p class="sub">Are you a cleaner, handyman, tutor, photographer or any local pro? Publish your listing for free, receive bookings and messages, and keep most of what you earn.</p>
    <div class="calc">
      <div><label>Jobs per week</label><input type="number" id="calcJobs" value="10" min="0" oninput="calc()"></div>
      <div><label>Average job price (USD)</label><input type="number" id="calcPrice" value="80" min="0" oninput="calc()"></div>
      <div><label>Your plan</label><select id="calcPlan" onchange="calc()"></select></div>
      <div class="out" id="calcOut"></div>
    </div>
    <div class="plans" id="plans" style="margin-top:20px"></div>
    <p style="margin-top:18px"><button class="btn green" onclick="openJoin()">Publish my listing — it's free</button></p>
  </section>

  <section class="block">
    <h2>💝 Support LocalPro</h2>
    <p class="sub">LocalPro is built independently. If it helps you, you can support development with crypto — any coin, converted automatically.</p>
    <a class="btn" style="display:inline-block;text-decoration:none" href="${SUPPORT_URL}" target="_blank" rel="noopener">Support us with crypto</a>
  </section>
</div>

<footer>
  ${FOOTER_LINKS}
  <b style="color:var(--text)">LocalPro</b> — Local Services Marketplace<br>
  Demo listings are samples. Bookings on demo pros are demonstrations and no payment is taken.<br>
  © <span id="year"></span> LocalPro · Made for customers and pros everywhere 🌍
</footer>

<div class="modal" id="modal"><div class="sheet" id="sheet"></div></div>
<div class="toast" id="toast"></div>

<script>
var token = localStorage.getItem("localpro_token");
if (!token) { token = "v_" + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem("localpro_token", token); }
var DATA = { categories: [], cities: [], plans: [], pros: [] };
var activeCat = "", favs = [], favOnly = false, currentPro = null, selectedPkg = null;

function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
function catName(id){ var c = DATA.categories.find(function(x){return x.id===id;}); return c ? c.icon+" "+c.name : id; }
function toast(t){ var el=document.getElementById("toast"); el.textContent=t; el.classList.add("show"); setTimeout(function(){el.classList.remove("show");},3400); }
function api(path, opts){ return fetch(path, opts).then(function(r){ return r.json().then(function(d){ if(!r.ok) throw new Error(d.error||"Something went wrong"); return d; }); }); }
function post(path, body){ return api(path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}); }

function load(){
  api("/api/marketplace").then(function(d){
    DATA = d;
    var citySel = document.getElementById("city");
    d.cities.forEach(function(c){ var o=document.createElement("option"); o.value=c; o.textContent="📍 "+c; citySel.appendChild(o); });
    var chips = document.getElementById("chips");
    chips.innerHTML = '<button class="chip active" data-cat="" onclick="setCat(this)">🌍 All services</button>' +
      d.categories.map(function(c){ return '<button class="chip" data-cat="'+c.id+'" onclick="setCat(this)">'+c.icon+" "+esc(c.name)+"</button>"; }).join("");
    document.getElementById("plans").innerHTML = d.plans.map(function(p,i){
      return '<div class="plan'+(i===1?" hot":"")+'"><h3>'+esc(p.name)+(i===1?" ⭐":"")+'</h3><div class="amt">$'+p.price+'<span style="font-size:15px;color:var(--muted)">/mo</span></div>'+
      '<p class="meta">'+p.commission+'% commission per booking</p><ul>'+p.features.map(function(f){return "<li>"+esc(f)+"</li>";}).join("")+"</ul></div>";
    }).join("");
    document.getElementById("calcPlan").innerHTML = d.plans.map(function(p){ return '<option value="'+p.commission+'">'+esc(p.name)+" ("+p.commission+"% commission)</option>"; }).join("");
    calc(); render();
  }).catch(function(e){ toast(e.message); });
  api("/api/favorites?token="+encodeURIComponent(token)).then(function(d){ favs=d.favorites||[]; render(); }).catch(function(){});
}
function setCat(btn){ activeCat = btn.getAttribute("data-cat"); document.querySelectorAll(".chip").forEach(function(c){c.classList.toggle("active",c===btn);}); render(); }
function toggleFavs(){ favOnly=!favOnly; document.getElementById("favBtn").textContent = favOnly ? "❤️ Showing favorites" : "❤️ Favorites"; render(); }

function filtered(){
  var q = document.getElementById("q").value.toLowerCase().trim();
  var city = document.getElementById("city").value;
  var sd = document.getElementById("sameDayOnly").checked;
  var list = DATA.pros.filter(function(p){
    if (activeCat && p.category!==activeCat) return false;
    if (city && p.city!==city) return false;
    if (sd && !p.sameDay) return false;
    if (favOnly && favs.indexOf(p.id)<0) return false;
    if (q){ var hay=(p.name+" "+p.blurb+" "+catName(p.category)+" "+(p.tags||[]).join(" ")).toLowerCase(); if(hay.indexOf(q)<0) return false; }
    return true;
  });
  var sort = document.getElementById("sort").value;
  list.sort(function(a,b){
    if(sort==="priceAsc") return a.priceFrom-b.priceFrom;
    if(sort==="priceDesc") return b.priceFrom-a.priceFrom;
    if(sort==="reviews") return b.reviews-a.reviews;
    return b.rating-a.rating || b.reviews-a.reviews;
  });
  return list;
}
function badges(p){
  return '<div class="badges">'+(p.demo?'<span class="badge demo">Demo</span>':"")+
    (p.verified?'<span class="badge verified">✓ Verified</span>':"")+
    (p.sameDay?'<span class="badge sameday">⚡ Same-day</span>':"")+
    '<span class="badge">'+esc(catName(p.category))+'</span></div>';
}
function render(){
  var list = filtered();
  document.getElementById("count").textContent = list.length + " pro" + (list.length===1?"":"s") + " found";
  var box = document.getElementById("results");
  if(!list.length){ box.innerHTML = '<div class="empty">No pros match your search yet.<br>Try another city or category — or be the first pro here!</div>'; return; }
  box.innerHTML = list.map(function(p){
    var fav = favs.indexOf(p.id)>=0;
    return '<article class="card">'+badges(p)+"<h3>"+esc(p.name)+"</h3>"+
      '<div class="meta"><span class="stars">★ '+Number(p.rating).toFixed(1)+"</span> ("+p.reviews+" reviews) · 📍 "+esc(p.city)+" · "+p.years+" yrs · "+p.jobs+" jobs</div>"+
      '<p class="blurb">'+esc(p.blurb)+"</p>"+
      '<div class="row"><div class="price">from <b>$'+p.priceFrom+"</b></div><span style='flex:1'></span>"+
      '<button class="fav'+(fav?" on":"")+'" title="Favorite" onclick="toggleFav(\\''+p.id+'\\')">'+(fav?"❤️":"🤍")+"</button>"+
      '<button class="btn ghost small" onclick="openPro(\\''+p.id+'\\')">View</button>'+
      '<button class="btn small" onclick="openPro(\\''+p.id+'\\',true)">Book</button></div></article>';
  }).join("");
}
function toggleFav(id){
  post("/api/favorites",{token:token,proId:id}).then(function(d){ favs=d.favorites; render(); }).catch(function(e){toast(e.message);});
}
function smartMatch(){
  var text = document.getElementById("problem").value.toLowerCase().trim();
  if(!text){ toast("Describe your problem first 💡"); return; }
  var scored = DATA.pros.map(function(p){
    var score=0; (p.tags||[]).forEach(function(t){ if(text.indexOf(t)>=0) score+=2; });
    if(text.indexOf(catName(p.category).toLowerCase())>=0) score+=1;
    return {p:p,score:score};
  }).filter(function(x){return x.score>0;}).sort(function(a,b){return b.score-a.score;});
  if(!scored.length){ toast("No exact match — showing all pros. Try words like leak, clean, math, dog…"); activeCat=""; }
  else { activeCat = scored[0].p.category; toast("Smart match: "+catName(activeCat)+" pros for you ✨");
    document.querySelectorAll(".chip").forEach(function(c){c.classList.toggle("active",c.getAttribute("data-cat")===activeCat);}); }
  document.getElementById("q").value=""; render();
  document.getElementById("results").scrollIntoView({behavior:"smooth"});
}
function openModal(html){ document.getElementById("sheet").innerHTML = '<button class="close" onclick="closeModal()">✕</button>'+html; document.getElementById("modal").classList.add("open"); }
function closeModal(){ document.getElementById("modal").classList.remove("open"); }
document.getElementById("modal").addEventListener("click",function(e){ if(e.target.id==="modal") closeModal(); });

function openPro(id, book){
  currentPro = DATA.pros.find(function(p){return p.id===id;});
  if(!currentPro) return;
  selectedPkg = currentPro.packages[0] ? currentPro.packages[0].name : null;
  var p = currentPro;
  var today = new Date().toISOString().slice(0,10);
  openModal(badges(p)+"<h2>"+esc(p.name)+"</h2>"+
    '<div class="meta"><span class="stars">★ '+Number(p.rating).toFixed(1)+"</span> ("+p.reviews+" reviews) · 📍 "+esc(p.city)+" · "+p.years+" years experience · "+p.jobs+" jobs done</div>"+
    '<p class="blurb" style="margin:12px 0">'+esc(p.blurb)+"</p>"+
    (p.demo?'<div class="notice warn">This is a <b>demo listing</b>. Booking and messaging are demonstrations — no payment is taken and no real pro is contacted.</div>':"")+
    "<h3>Packages</h3><div id='pkgs'>"+p.packages.map(function(pkg){
      return '<div class="pkg'+(pkg.name===selectedPkg?" sel":"")+'" onclick="selectPkg(this,\\''+esc(pkg.name).replace(/'/g,"\\\\'")+'\\')"><div class="grow"><b>'+esc(pkg.name)+"</b><div class='meta'>"+esc(pkg.desc)+'</div></div><b style="font-size:20px">$'+pkg.price+"</b></div>";
    }).join("")+"</div>"+
    "<h3 style='margin-top:18px'>Book this pro</h3>"+
    '<div class="formgrid"><div><label>Your name</label><input id="bkName" placeholder="Jane Smith"></div>'+
    '<div><label>Date</label><input id="bkDate" type="date" min="'+today+'" value="'+today+'"></div>'+
    '<div><label>Time</label><input id="bkTime" type="time" value="10:00"></div>'+
    '<div><label>Note (optional)</label><input id="bkNote" placeholder="Any details for the pro"></div></div>'+
    '<label style="margin-top:13px"><input type="checkbox" id="bkUrgent" style="width:auto"> ⚡ Urgent — same-day if possible</label>'+
    '<div class="row" style="margin-top:16px"><button class="btn green" onclick="book()">Confirm booking</button>'+
    '<button class="btn ghost" onclick="openChat()">💬 Message</button></div><div id="bkResult"></div>');
  if(book) setTimeout(function(){ var el=document.getElementById("bkName"); if(el) el.focus(); },60);
}
function selectPkg(el,name){ selectedPkg=name; document.querySelectorAll(".pkg").forEach(function(x){x.classList.remove("sel");}); el.classList.add("sel"); }
function book(){
  var body={token:token,proId:currentPro.id,package:selectedPkg,
    name:document.getElementById("bkName").value,date:document.getElementById("bkDate").value,
    time:document.getElementById("bkTime").value,note:document.getElementById("bkNote").value,
    urgent:document.getElementById("bkUrgent").checked};
  post("/api/bookings",body).then(function(d){
    var b=d.booking;
    document.getElementById("bkResult").innerHTML='<div class="notice">🎉 Booking confirmed!<br>Code: <b>'+esc(b.code)+"</b><br>"+esc(b.proName)+" · "+esc(b.package)+" · $"+b.price+"<br>📅 "+esc(b.date)+" at "+esc(b.time)+(b.urgent?" · ⚡ Urgent":"")+(b.demo?"<br>(Demo booking — no payment taken.)":"")+"</div>";
    toast("Booking confirmed: "+b.code);
  }).catch(function(e){ toast(e.message); });
}
function openBookings(){
  api("/api/bookings?token="+encodeURIComponent(token)).then(function(d){
    var list=d.bookings||[];
    openModal("<h2>📋 My bookings</h2>"+(list.length?list.map(function(b){
      return '<div class="booking"><b>'+esc(b.code)+"</b> · "+esc(b.proName)+(b.demo?' <span class="badge demo">Demo</span>':"")+"<br>"+
        esc(b.package)+" · $"+b.price+" · 📍 "+esc(b.city)+"<br>📅 "+esc(b.date)+" at "+esc(b.time)+(b.urgent?" · ⚡ Urgent":"")+
        "<br>Status: <b>"+esc(b.status)+"</b>"+
        (b.status==="confirmed"?' <button class="btn danger small" style="margin-left:8px" onclick="cancelBooking(\\''+b.code+'\\')">Cancel</button>':"")+"</div>";
    }).join(""):'<div class="empty">No bookings yet. Find a pro and book in minutes!</div>'));
  }).catch(function(e){toast(e.message);});
}
function cancelBooking(code){
  api("/api/bookings/"+encodeURIComponent(code)+"?token="+encodeURIComponent(token),{method:"DELETE"})
    .then(function(){ toast("Booking cancelled"); openBookings(); }).catch(function(e){toast(e.message);});
}
function openChat(){
  var p=currentPro;
  api("/api/messages?token="+encodeURIComponent(token)).then(function(d){
    var msgs=(d.messages||[]).filter(function(m){return m.proId===p.id;});
    openModal("<h2>💬 "+esc(p.name)+"</h2>"+(p.demo?'<div class="notice warn">Demo listing — replies are automatic demo replies.</div>':"")+
      '<div class="chat" id="chat">'+(msgs.length?msgs.map(msgHtml).join(""):'<div class="empty">Say hello 👋</div>')+"</div>"+
      '<div class="row"><input id="chatText" placeholder="Write a message…" style="flex:1" onkeydown="if(event.key===\\'Enter\\')sendMsg()">'+
      '<button class="btn" onclick="sendMsg()">Send</button></div>'+
      '<p style="margin-top:14px"><button class="btn ghost small" onclick="openPro(\\''+p.id+'\\')">← Back to profile</button></p>');
  }).catch(function(e){toast(e.message);});
}
function msgHtml(m){ return '<div class="msg '+(m.from==="you"?"you":"pro")+'">'+esc(m.text)+(m.demo&&m.from==="pro"?' <span class="badge demo">Demo reply</span>':"")+"</div>"; }
function sendMsg(){
  var input=document.getElementById("chatText"); var text=input.value.trim(); if(!text) return;
  post("/api/messages",{token:token,proId:currentPro.id,text:text}).then(function(d){
    var chat=document.getElementById("chat"); if(chat.querySelector(".empty")) chat.innerHTML="";
    d.messages.forEach(function(m){ chat.innerHTML+=msgHtml(m); });
    chat.scrollTop=chat.scrollHeight; input.value="";
  }).catch(function(e){toast(e.message);});
}
function openJoin(){
  openModal("<h2>💼 Become a Pro</h2><p class='meta' style='margin-bottom:6px'>Publish your listing instantly. Free plan: 15% commission only when you get booked.</p>"+
    '<div class="formgrid"><div><label>Business / your name *</label><input id="jName" placeholder="e.g. Alex Plumbing"></div>'+
    '<div><label>Category *</label><select id="jCat">'+DATA.categories.map(function(c){return '<option value="'+c.id+'">'+c.icon+" "+esc(c.name)+"</option>";}).join("")+"</select></div>"+
    '<div><label>City *</label><select id="jCity">'+DATA.cities.map(function(c){return "<option>"+esc(c)+"</option>";}).join("")+"</select></div>"+
    '<div><label>Starting price (USD) *</label><input id="jPrice" type="number" min="1" value="60"></div>'+
    '<div><label>Years of experience</label><input id="jYears" type="number" min="0" value="3"></div>'+
    '<div><label>Package name</label><input id="jPkg" placeholder="Standard Service"></div></div>'+
    '<div style="margin-top:13px"><label>About you</label><textarea id="jBlurb" rows="3" placeholder="What do you do best?"></textarea></div>'+
    '<div style="margin-top:13px"><label>Keywords (comma separated)</label><input id="jTags" placeholder="leak, plumbing, repair"></div>'+
    '<label style="margin-top:13px"><input type="checkbox" id="jSameDay" style="width:auto"> ⚡ I offer same-day service</label>'+
    '<div class="row" style="margin-top:16px"><button class="btn green" onclick="join()">Publish my listing</button></div><div id="jResult"></div>');
}
function join(){
  var body={name:document.getElementById("jName").value,category:document.getElementById("jCat").value,
    city:document.getElementById("jCity").value,price:Number(document.getElementById("jPrice").value),
    years:Number(document.getElementById("jYears").value),packageName:document.getElementById("jPkg").value,
    blurb:document.getElementById("jBlurb").value,tags:document.getElementById("jTags").value,
    sameDay:document.getElementById("jSameDay").checked};
  post("/api/listings",body).then(function(d){
    DATA.pros.unshift(d.listing); activeCat=""; favOnly=false; render();
    document.getElementById("jResult").innerHTML='<div class="notice">🎉 Welcome to LocalPro, <b>'+esc(d.listing.name)+"</b>! Your listing is now live at the top of the marketplace.</div>";
    toast("Listing published 🎉");
  }).catch(function(e){ toast(e.message); });
}
function calc(){
  var jobs=Number(document.getElementById("calcJobs").value)||0;
  var price=Number(document.getElementById("calcPrice").value)||0;
  var comm=Number(document.getElementById("calcPlan").value)||15;
  var gross=jobs*price*4.33, net=gross*(1-comm/100);
  document.getElementById("calcOut").innerHTML="Estimated monthly earnings<br><b>$"+Math.round(net).toLocaleString()+"</b><br><span class='meta'>after "+comm+"% commission (gross $"+Math.round(gross).toLocaleString()+")</span>";
}
document.getElementById("year").textContent=new Date().getFullYear();
load();
</script>
</body>
</html>`;

// ---------- SEO routes ----------
function robotsTxt(origin) {
  return new Response(`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
function sitemapXml(origin) {
  const entries = [
    { path: "/", changefreq: "daily", priority: "1.0" },
    ...CATEGORIES.map((c) => ({ path: `/services/${c.id}`, changefreq: "weekly", priority: "0.8" })),
    ...CITIES.map((c) => ({ path: `/cities/${slugify(c)}`, changefreq: "weekly", priority: "0.8" })),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    entries.map((e) => `  <url><loc>${origin}${e.path}</loc><changefreq>${e.changefreq}</changefreq><priority>${e.priority}</priority></url>`).join("\n") +
    `\n</urlset>\n`;
  return new Response(body, { headers: { "content-type": "application/xml; charset=utf-8" } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith("/api/")) return await handleApi(request, env, url);
      if (url.pathname === "/robots.txt") return robotsTxt(url.origin);
      if (url.pathname === "/sitemap.xml") return sitemapXml(url.origin);
      if (url.pathname === "/og.svg") {
        return new Response(OG_SVG, { headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=86400" } });
      }
      const seoPath = url.pathname.replace(/\/+$/, "");
      if (seoPath.startsWith("/services/")) {
        const cat = CATEGORIES.find((c) => c.id === seoPath.slice("/services/".length));
        if (cat) return new Response(servicePage(cat), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff" } });
        return new Response("Not found", { status: 404 });
      }
      if (seoPath.startsWith("/cities/")) {
        const city = CITY_SEO.find((c) => slugify(c.name) === seoPath.slice("/cities/".length));
        if (city) return new Response(cityPage(city), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff" } });
        return new Response("Not found", { status: 404 });
      }
      if (url.pathname === "/" || url.pathname === "/index.html") {
        return new Response(HTML, {
          headers: {
            "content-type": "text/html; charset=utf-8",
            "cache-control": "public, max-age=300",
            "x-content-type-options": "nosniff",
          },
        });
      }
      return new Response("Not found", { status: 404 });
    } catch (err) {
      return json({ error: "Server error" }, 500);
    }
  },
};
