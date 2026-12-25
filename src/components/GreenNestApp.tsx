"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Leaf, Search, ShoppingBag, UserRound, Star, MapPin, ArrowRight, ShieldCheck, Menu, X } from "lucide-react";

type Mode = "home" | "product" | "gardener" | "booking" | "cart" | "tracking" | "orders" | "auth" | "profile" | "vendor" | "admin";
type Product = {
  id: string; name: string; category: string; price: number; stockQty: number; imageUrl: string;
  featured: boolean; description: string; careGuide: Record<string, string>; nursery?: { name: string; city: string };
};
type Gardener = {
  id: string; name: string; bio: string; specialties: string[]; hourlyRate: number; rating: number;
  reviewCount: number; imageUrl: string; availableSlots: string[]; city?: string;
};
type CartLine = { productId: string; quantity: number; product: Product };
type User = { id: string; name: string; email: string; role: "CUSTOMER" | "VENDOR" | "ADMIN"; address: string; city: string; notificationPrefs: Record<string, boolean> };
type ApiData = Record<string, unknown>;

const CART_KEY = "greennest_cart";

function cartSnapshot() {
  try { return window.localStorage.getItem(CART_KEY) ?? "[]"; }
  catch { return "[]"; }
}

function subscribeToCart(onChange: () => void) {
  window.addEventListener("greennest-cart-change", onChange);
  return () => window.removeEventListener("greennest-cart-change", onChange);
}

function parseCartSnapshot(snapshot: string): CartLine[] {
  try { return JSON.parse(snapshot) as CartLine[]; }
  catch { return []; }
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    credentials: "same-origin",
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof payload.error === "string" ? payload.error : "Something went wrong. Please try again.");
  return payload as T;
}

const money = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(value);
const categories = ["ALL", "INDOOR", "OUTDOOR", "SEEDS", "POTS", "TOOLS"];
const categoryTiles = [
  { value: "ALL", title: "All the good things", imageUrl: "/images/greennest_marketplace/image_1.png" },
  { value: "INDOOR", title: "Indoor plants", imageUrl: "/images/catalog/sunlit-plant.webp" },
  { value: "OUTDOOR", title: "Outdoor garden", imageUrl: "/images/catalog/raised-garden.webp" },
  { value: "SEEDS", title: "Seeds to sow", imageUrl: "/images/catalog/seedlings.webp" },
  { value: "POTS", title: "Pots & planters", imageUrl: "/images/catalog/mini-potted-succulent.webp" },
  { value: "TOOLS", title: "Garden tools", imageUrl: "/images/catalog/potting-soil-scoop.webp" },
];
const vendorSlotOptions = Array.from({ length: 7 }, (_, index) => {
  const date = new Date();
  date.setDate(date.getDate() + index + 1);
  date.setHours(index % 2 === 0 ? 9 : 13, 0, 0, 0);
  return date.toISOString();
});
const demoAccounts = process.env.NODE_ENV === "production" ? [] : [
  { role: "CUSTOMER", email: "customer@greennest.com", title: "Customer" },
  { role: "VENDOR", email: "vendor@greennest.com", title: "Vendor" },
  { role: "ADMIN", email: "admin@greennest.com", title: "Admin" },
];

export function GreenNestApp({ mode, id }: { mode: Mode; id?: string }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [gardeners, setGardeners] = useState<Gardener[]>([]);
  const [detail, setDetail] = useState<ApiData | null>(null);
  const [dashboard, setDashboard] = useState<ApiData | null>(null);
  const cartValue = useSyncExternalStore(subscribeToCart, cartSnapshot, () => "[]");
  const cart = parseCartSnapshot(cartValue);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("ALL");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [productQuantity, setProductQuantity] = useState(1);
  const [bookingSelected, setBookingSelected] = useState("");
  const [serviceType, setServiceType] = useState("Plant care & pruning");
  const [bookingAddress, setBookingAddress] = useState("");
  const [bookingNotes, setBookingNotes] = useState("");
  const [deliveryType, setDeliveryType] = useState<"DELIVERY" | "PICKUP">("DELIVERY");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [ordersTab, setOrdersTab] = useState<"orders" | "bookings">("orders");
  const [registerMode, setRegisterMode] = useState(false);
  const [authRole, setAuthRole] = useState("CUSTOMER");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("password123");
  const [authName, setAuthName] = useState("");
  const [profileName, setProfileName] = useState<string | null>(null);
  const [profileAddress, setProfileAddress] = useState<string | null>(null);
  const [profileCity, setProfileCity] = useState<string | null>(null);
  const [profilePrefs, setProfilePrefs] = useState<Record<string, boolean> | null>(null);

  const loadData = useCallback(async () => {
    setNotice("");
    try {
      if (mode === "home") {
        const [productRows, gardenerRows] = await Promise.all([
          api<Product[]>("/api/products"),
          api<Gardener[]>("/api/gardeners"),
        ]);
        setProducts(productRows);
        setGardeners(gardenerRows);
      } else if (mode === "product" && id) {
        setDetail(await api<ApiData>(`/api/products/${id}`));
      } else if (mode === "gardener" && id) {
        setDetail(await api<ApiData>(`/api/gardeners/${id}`));
      } else if (mode === "orders") {
        setDashboard(await api<ApiData>("/api/orders/history"));
      } else if (mode === "tracking" && id) {
        try {
          setDetail(await api<ApiData>(`/api/orders/${id}`));
        } catch {
          setDetail(await api<ApiData>(`/api/bookings/${id}`));
        }
      } else if (mode === "profile") {
        setDetail(await api<ApiData>("/api/auth/me"));
      } else if (mode === "vendor") {
        setDashboard(await api<ApiData>("/api/vendor/dashboard"));
      } else if (mode === "admin") {
        setDashboard(await api<ApiData>("/api/admin/kpis"));
      } else if (mode === "booking") {
        const rows = await api<Gardener[]>("/api/gardeners");
        setGardeners(rows);
        const selected = new URLSearchParams(window.location.search).get("id");
        if (selected) setDetail(await api<ApiData>(`/api/gardeners/${selected}`));
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not load this page.");
    }
  }, [mode, id]);

  useEffect(() => {
    void api<User>("/api/auth/me").then(setUser).catch(() => setUser(null));
    const dataTimer = mode !== "auth" && mode !== "cart"
      ? window.setTimeout(() => { void loadData(); }, 0)
      : undefined;
    if (mode === "tracking" && id) {
      const timer = window.setInterval(() => { void loadData(); }, 6000);
      return () => { if (dataTimer) window.clearTimeout(dataTimer); window.clearInterval(timer); };
    }
    return () => { if (dataTimer) window.clearTimeout(dataTimer); };
  }, [loadData, mode, id]);

  const saveCart = (next: CartLine[]) => {
    window.localStorage.setItem(CART_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("greennest-cart-change"));
  };
  const addToCart = (product: Product, quantity = 1) => {
    const line = cart.find((entry) => entry.productId === product.id);
    saveCart(line
      ? cart.map((entry) => entry.productId === product.id ? { ...entry, quantity: entry.quantity + quantity } : entry)
      : [...cart, { productId: product.id, quantity, product }]);
    setNotice(`${product.name} added to your cart.`);
  };
  const updateQuantity = (productId: string, quantity: number) => {
    saveCart(quantity < 1 ? cart.filter((line) => line.productId !== productId) : cart.map((line) => line.productId === productId ? { ...line, quantity } : line));
  };
  const reload = () => { void loadData(); };

  async function submitJson(url: string, method: string, body: unknown) {
    setBusy(true);
    setNotice("");
    try {
      await api(url, { method, body: JSON.stringify(body) });
      setNotice("Saved successfully.");
      return true;
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save your changes.");
      return false;
    } finally { setBusy(false); }
  }

  const header = (
    <header className="sticky top-0 z-30 border-b border-outline-variant bg-white">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-primary">
          <span className="grid size-9 place-items-center rounded-full bg-primary text-white"><Leaf size={19} /></span> GreenNest
        </Link>
        <nav className="hidden items-center gap-7 md:flex">
          <Link className="text-sm font-semibold text-on-surface-variant hover:text-primary" href="/">Plants & supplies</Link>
          <Link className="text-sm font-semibold text-on-surface-variant hover:text-primary" href="/#gardeners">Gardeners</Link>
          <Link className="text-sm font-semibold text-on-surface-variant hover:text-primary" href="/orders">My orders</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link className="relative grid size-10 place-items-center rounded-full hover:bg-surface-low" aria-label="Cart" href="/cart">
            <ShoppingBag size={19} /><span className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-accent text-[11px] font-bold text-white">{cart.reduce((sum, line) => sum + line.quantity, 0)}</span>
          </Link>
          <Link className="grid size-10 place-items-center rounded-full hover:bg-surface-low" aria-label="Profile" href={user ? "/profile" : "/auth"}><UserRound size={19} /></Link>
          <button onClick={() => setMobileMenu(!mobileMenu)} aria-label="Toggle navigation" className="grid size-10 place-items-center rounded-full md:hidden">{mobileMenu ? <X size={20} /> : <Menu size={20} />}</button>
        </div>
      </div>
      {mobileMenu && <div className="grid gap-1 border-t border-outline-variant bg-white px-4 py-3 md:hidden"><Link className="p-2" href="/">Plants & supplies</Link><Link className="p-2" href="/#gardeners">Gardeners</Link><Link className="p-2" href="/orders">My orders</Link></div>}
    </header>
  );

  const shell = (content: React.ReactNode) => (
    <><div className="min-h-screen">{header}<main className="mx-auto max-w-[1200px] px-4 py-7 md:px-6 md:py-10">{notice && <div role="status" className="mb-5 rounded-xl border border-secondary-container bg-secondary-container/60 px-4 py-3 text-sm text-primary">{notice}</div>}{content}</main><footer className="border-t border-outline-variant bg-white"><div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-4 py-6 text-sm text-on-surface-variant md:flex-row md:justify-between md:px-6"><span>GreenNest · Grow something good.</span><span>Local plants, trusted hands, happier homes.</span></div></footer></div></>
  );

  const productCard = (product: Product) => (
    <article key={product.id} className="card group overflow-hidden">
      <Link href={`/products/${product.id}`} className="block overflow-hidden bg-surface-low">
        <Image src={product.imageUrl} alt={product.name} width={720} height={540} className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
      </Link>
      <div className="p-4">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-secondary">{product.category.toLowerCase()}</p>
        <Link href={`/products/${product.id}`} className="font-display text-lg font-semibold text-on-surface hover:text-primary">{product.name}</Link>
        <p className="mt-1 line-clamp-2 min-h-10 text-sm text-on-surface-variant">{product.description}</p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="mono font-semibold">{money(product.price)}</span>
          <button className="btn-primary px-4 py-2 text-sm" disabled={!product.stockQty} onClick={() => addToCart(product)}>{product.stockQty ? "Add to cart" : "Sold out"}</button>
        </div>
      </div>
    </article>
  );

  const gardenerCard = (gardener: Gardener) => (
    <article key={gardener.id} className="card flex gap-4 p-4">
      <Image src={gardener.imageUrl} alt={gardener.name} width={80} height={80} className="size-16 shrink-0 rounded-full border border-outline-variant object-cover" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2"><h3 className="font-display text-lg font-semibold">{gardener.name}</h3><span className="inline-flex items-center gap-1 rounded-full bg-secondary-container px-2 py-1 text-[11px] font-semibold text-primary"><ShieldCheck size={13} /> Verified</span></div>
        <p className="mt-1 flex items-center gap-1 text-sm text-on-surface-variant"><Star size={14} className="fill-accent text-accent" /> {gardener.rating.toFixed(1)} ({gardener.reviewCount} reviews) · {money(gardener.hourlyRate)}/hr</p>
        <p className="mt-2 line-clamp-2 text-sm text-on-surface-variant">{gardener.bio}</p>
        <div className="mt-3 flex flex-wrap gap-2">{gardener.specialties.slice(0, 3).map((tag) => <span key={tag} className="rounded-full bg-surface-low px-3 py-1 text-xs text-secondary">{tag}</span>)}</div>
        <Link href={`/gardeners/${gardener.id}`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">Meet {gardener.name.split(" ")[0]} <ArrowRight size={15} /></Link>
      </div>
    </article>
  );

  function Home() {
    const searchProducts = async (event: FormEvent) => {
      event.preventDefault();
      const params = new URLSearchParams();
      if (query.trim()) params.set("search", query.trim());
      if (category !== "ALL") params.set("category", category);
      try { setProducts(await api<Product[]>(`/api/products?${params}`)); }
      catch (error) { setNotice(error instanceof Error ? error.message : "Could not search products."); }
    };
    const visibleProducts = category === "ALL" ? products : products.filter((p) => p.category === category);
    return <div className="space-y-12">
      <section className="relative overflow-hidden rounded-[24px] bg-primary px-6 py-10 text-white md:px-12 md:py-14">
        <div className="relative z-10 max-w-2xl md:max-w-[58%]">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[.16em] text-[#94D1DD]">A little more green, every day</p>
          <h1 className="font-display text-4xl font-bold leading-tight md:text-5xl">Find your next favorite plant.</h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-white/80">Shop from neighborhood nurseries and get a hand from gardeners who know your corner of the world.</p>
          <form onSubmit={searchProducts} className="mt-7 flex max-w-xl rounded-full bg-white p-1.5">
            <Search size={20} className="ml-3 mt-2.5 shrink-0 text-secondary" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-0 flex-1 border-0 px-3 py-2 text-sm text-on-surface outline-none focus:ring-0" placeholder="Search plants, pots, and more" aria-label="Search products" />
            <button className="btn-primary shrink-0 px-5 py-2.5 text-sm">Search</button>
          </form>
        </div>
        <div aria-hidden className="absolute right-8 top-1/2 hidden -translate-y-1/2 md:block">
          <div className="relative size-64 rotate-2 overflow-hidden rounded-[30px] border-4 border-white/20 shadow-2xl lg:size-72">
            <Image src="/images/catalog/rose-garden.webp" alt="" fill sizes="(max-width: 1024px) 256px, 288px" className="object-cover" />
          </div>
          <div className="absolute -bottom-4 -left-8 rounded-2xl border border-white/30 bg-white/95 px-4 py-3 text-primary shadow-lg">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">A little greener</p>
            <p className="font-display text-sm font-bold">Starts right here</p>
          </div>
        </div>
      </section>
      <section aria-label="Shop by category">
        <div className="mb-5">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">Find your kind of green</p>
          <h2 className="mt-1 font-display text-2xl font-semibold">Browse by collection</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categoryTiles.map((tile) => {
            const count = tile.value === "ALL" ? products.length : products.filter((product) => product.category === tile.value).length;
            return (
              <button
                key={tile.value}
                type="button"
                onClick={() => setCategory(tile.value)}
                className="group relative aspect-[1.25] overflow-hidden rounded-2xl text-left shadow-sm ring-1 ring-black/5"
                aria-label={`${tile.title}, ${count} products`}
              >
                <Image
                  src={tile.imageUrl}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 48vw, (max-width: 1024px) 31vw, 16vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-110"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                <span className="absolute inset-x-3 bottom-3 text-white">
                  <span className="block font-display text-sm font-semibold leading-tight sm:text-base">{tile.title}</span>
                  <span className="mt-1 block text-xs text-white/80">{count} {count === 1 ? "find" : "finds"}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-semibold uppercase tracking-widest text-accent">Picked for your home</p><h2 className="mt-1 font-display text-2xl font-semibold">Plants & supplies</h2><p className="mt-1 text-sm text-on-surface-variant">{visibleProducts.length} locally loved finds, ready to grow.</p></div><Link href="/orders" className="text-sm font-semibold text-primary">Your orders <ArrowRight className="ml-1 inline" size={15} /></Link></div>
        <div className="mb-5 flex gap-2 overflow-x-auto pb-2">{categories.map((item) => <button key={item} onClick={() => setCategory(item)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${category === item ? "bg-primary text-white" : "border border-outline-variant bg-white text-secondary hover:bg-surface-low"}`}>{item === "ALL" ? "Everything" : item[0] + item.slice(1).toLowerCase()}</button>)}</div>
        {visibleProducts.length ? <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{visibleProducts.map(productCard)}</div> : <p className="card p-8 text-center text-on-surface-variant">No plants in this category just yet. Try another filter.</p>}
      </section>
      <section id="gardeners">
        <div className="mb-5"><p className="text-sm font-semibold uppercase tracking-widest text-accent">Good people, greener spaces</p><h2 className="mt-1 font-display text-2xl font-semibold">Meet verified local gardeners</h2></div>
        {gardeners.length ? <div className="grid gap-4 lg:grid-cols-2">{gardeners.map(gardenerCard)}</div> : <p className="card p-8 text-center text-on-surface-variant">No verified gardeners are available yet.</p>}
      </section>
    </div>;
  }

  function ProductDetail() {
    if (!detail) return <LoadingOrError />;
    const product = detail as unknown as Product;
    return <section className="grid gap-7 lg:grid-cols-2">
      <Image className="card aspect-square w-full object-cover" src={product.imageUrl} alt={product.name} width={1000} height={1000} />
      <div className="py-2">
        <p className="text-sm font-semibold uppercase tracking-widest text-accent">{product.category.toLowerCase()}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold md:text-4xl">{product.name}</h1>
        <p className="mono mt-4 text-2xl font-semibold">{money(product.price)}</p>
        <p className="mt-3 text-sm text-success">{product.stockQty > 0 ? `In stock · ${product.stockQty} left` : "Currently out of stock"}</p>
        <p className="mt-5 leading-7 text-on-surface-variant">{product.description}</p>
        <div className="mt-6 flex items-center gap-3"><button className="btn-secondary size-10 px-0" onClick={() => setProductQuantity(Math.max(1, productQuantity - 1))}>−</button><span className="mono w-8 text-center">{productQuantity}</span><button className="btn-secondary size-10 px-0" onClick={() => setProductQuantity(Math.min(product.stockQty, productQuantity + 1))}>+</button><button className="btn-primary ml-2 flex-1" disabled={!product.stockQty} onClick={() => addToCart(product, productQuantity)}>Add to cart</button></div>
        <div className="card mt-8 p-5"><h2 className="font-display text-xl font-semibold">Care guide</h2><dl className="mt-4 space-y-3">{Object.entries(product.careGuide ?? {}).map(([key, value]) => <div key={key} className="flex flex-col gap-1 border-b border-surface-container pb-3 last:border-0"><dt className="text-xs font-bold uppercase tracking-wide text-secondary">{key}</dt><dd className="text-sm">{String(value)}</dd></div>)}</dl></div>
        {product.nursery && <p className="mt-4 flex items-center gap-1 text-sm text-on-surface-variant"><MapPin size={15} /> {product.nursery.name} · {product.nursery.city}</p>}
      </div>
    </section>;
  }

  function GardenerDetail() {
    if (!detail) return <LoadingOrError />;
    const gardener = detail as unknown as Gardener & { reviews?: Array<{ id: string; rating: number; comment: string; user: { name: string }; createdAt: string }> };
    return <div className="mx-auto max-w-3xl space-y-6">
      <section className="card flex flex-col gap-5 p-6 sm:flex-row sm:items-center"><Image src={gardener.imageUrl} width={96} height={96} className="size-24 rounded-full object-cover" alt={gardener.name} /><div className="flex-1"><span className="inline-flex items-center gap-1 rounded-full bg-secondary-container px-3 py-1 text-xs font-semibold text-primary"><ShieldCheck size={14} /> Verified gardener</span><h1 className="mt-2 font-display text-3xl font-semibold">{gardener.name}</h1><p className="mt-1 text-sm text-on-surface-variant">{gardener.city ?? "Portland"} · <Star size={14} className="inline fill-accent text-accent" /> {gardener.rating.toFixed(1)} ({gardener.reviewCount} reviews)</p></div><p className="mono text-lg font-semibold">{money(gardener.hourlyRate)}<span className="font-body text-sm font-normal"> / hour</span></p></section>
      <section className="card p-6"><h2 className="font-display text-xl font-semibold">A little about {gardener.name.split(" ")[0]}</h2><p className="mt-3 leading-7 text-on-surface-variant">{gardener.bio}</p><div className="mt-4 flex flex-wrap gap-2">{gardener.specialties.map((tag) => <span key={tag} className="rounded-full bg-surface-low px-4 py-2 text-sm text-secondary">{tag}</span>)}</div><h3 className="mt-6 font-display font-semibold">Next available visits</h3><div className="mt-3 flex flex-wrap gap-2">{gardener.availableSlots.slice(0, 4).map((slot) => <span key={slot} className="rounded-full border border-outline-variant px-3 py-2 text-sm">{new Date(slot).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric" })}</span>)}</div><Link className="btn-primary mt-6 w-full sm:w-auto" href={`/book-gardener?id=${gardener.id}`}>Book a visit</Link></section>
      <section className="space-y-3"><h2 className="font-display text-xl font-semibold">Reviews</h2>{gardener.reviews?.length ? gardener.reviews.map((review) => <article key={review.id} className="card p-5"><div className="flex justify-between"><strong>{review.user.name}</strong><span className="text-sm text-accent">★ {review.rating}/5</span></div><p className="mt-2 text-sm leading-6 text-on-surface-variant">{review.comment}</p></article>) : <p className="card p-5 text-on-surface-variant">No reviews yet.</p>}</section>
    </div>;
  }

  function Booking() {
    const gardenerId = detail?.id ? String(detail.id) : "";
    const gardener = gardeners.find((entry) => entry.id === gardenerId) ?? (detail as unknown as Gardener | null);
    const submit = async (event: FormEvent) => {
      event.preventDefault();
      if (!gardener || !bookingSelected) { setNotice("Choose a gardener and an available time."); return; }
      if (await submitJson("/api/bookings", "POST", { gardenerId: gardener.id, serviceType, scheduledAt: new Date(bookingSelected).toISOString(), address: bookingAddress, notes: bookingNotes })) router.push("/orders");
    };
    return <div className="mx-auto max-w-3xl"><p className="text-sm font-semibold uppercase tracking-widest text-accent">A helping hand at home</p><h1 className="mt-1 font-display text-3xl font-semibold">Book a gardener visit</h1>{gardener && <div className="card mt-5 flex items-center gap-3 p-4"><Image src={gardener.imageUrl} width={56} height={56} alt="" className="size-14 rounded-full object-cover" /><div><strong>{gardener.name}</strong><p className="text-sm text-on-surface-variant">{money(gardener.hourlyRate)} per hour</p></div></div>}
      {!gardener && gardeners.length > 0 && <div className="mt-5 grid gap-3 sm:grid-cols-2">{gardeners.map((entry) => <button key={entry.id} onClick={() => { setBookingSelected(""); setDetail(entry as unknown as ApiData); }} className="card p-4 text-left hover:border-primary"><strong>{entry.name}</strong><p className="mt-1 text-sm text-on-surface-variant">{entry.specialties.slice(0, 2).join(" · ")}</p></button>)}</div>}
      {gardener && <form onSubmit={submit} className="card mt-5 space-y-5 p-5 md:p-7"><label className="block text-sm font-semibold">Visit type<select className="input mt-2" value={serviceType} onChange={(e) => setServiceType(e.target.value)}>{["Plant care & pruning", "Repotting", "Lawn maintenance", "Garden design"].map((item) => <option key={item}>{item}</option>)}</select></label><div><label className="text-sm font-semibold" htmlFor="slot">Available time</label><select required className="input mt-2" id="slot" value={bookingSelected} onChange={(e) => setBookingSelected(e.target.value)}><option value="">Choose a visit time</option>{gardener.availableSlots.map((slot) => <option key={slot} value={slot}>{new Date(slot).toLocaleString(undefined, { weekday: "long", month: "long", day: "numeric", hour: "numeric" })}</option>)}</select></div><label className="block text-sm font-semibold">Visit address<input required className="input mt-2" value={bookingAddress} onChange={(e) => setBookingAddress(e.target.value)} placeholder="Street address, city" /></label><label className="block text-sm font-semibold">Anything we should know?<textarea className="input mt-2 min-h-24" value={bookingNotes} onChange={(e) => setBookingNotes(e.target.value)} /></label><button disabled={busy} className="btn-primary w-full">Request visit · {money(gardener.hourlyRate)}/hr</button></form>}
    </div>;
  }

  function Cart() {
    const subtotal = cart.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
    const checkout = async () => {
      if (!cart.length) return;
      if (await submitJson("/api/orders", "POST", { deliveryType, address: deliveryType === "PICKUP" ? "Pick up at the nursery" : deliveryAddress, items: cart.map(({ productId, quantity }) => ({ productId, quantity })) })) {
        saveCart([]);
        router.push("/orders");
      }
    };
    return <div className="mx-auto max-w-4xl"><p className="text-sm font-semibold uppercase tracking-widest text-accent">Almost yours</p><h1 className="mt-1 font-display text-3xl font-semibold">Your cart</h1>{cart.length ? <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]"><div className="space-y-3">{cart.map((line) => <article key={line.productId} className="card flex gap-4 p-4"><Image src={line.product.imageUrl} alt={line.product.name} width={96} height={96} className="size-24 rounded-xl object-cover" /><div className="min-w-0 flex-1"><Link href={`/products/${line.productId}`} className="font-display font-semibold hover:text-primary">{line.product.name}</Link><p className="mono mt-1 text-sm">{money(line.product.price)}</p><div className="mt-3 flex items-center gap-3"><button className="btn-secondary size-8 px-0" onClick={() => updateQuantity(line.productId, line.quantity - 1)}>−</button><span className="mono text-sm">{line.quantity}</span><button className="btn-secondary size-8 px-0" onClick={() => updateQuantity(line.productId, line.quantity + 1)}>+</button></div></div><button aria-label={`Remove ${line.product.name}`} onClick={() => updateQuantity(line.productId, 0)} className="self-start px-2 text-xl text-on-surface-variant">×</button></article>)}</div><aside className="card h-fit space-y-4 p-5"><h2 className="font-display text-xl font-semibold">Checkout</h2><div className="grid grid-cols-2 gap-2"><button onClick={() => setDeliveryType("DELIVERY")} className={`rounded-full border px-3 py-2 text-sm font-semibold ${deliveryType === "DELIVERY" ? "border-primary bg-secondary-container text-primary" : "border-outline-variant"}`}>Delivery</button><button onClick={() => setDeliveryType("PICKUP")} className={`rounded-full border px-3 py-2 text-sm font-semibold ${deliveryType === "PICKUP" ? "border-primary bg-secondary-container text-primary" : "border-outline-variant"}`}>Pickup</button></div>{deliveryType === "DELIVERY" && <input required className="input" placeholder="Delivery address" value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} />}<div className="flex justify-between border-t border-surface-container pt-4"><span>Subtotal</span><span className="mono font-semibold">{money(subtotal)}</span></div><p className="text-xs text-on-surface-variant">Final total and stock are confirmed securely when you place your order.</p><button disabled={busy || (deliveryType === "DELIVERY" && deliveryAddress.trim().length < 3)} className="btn-primary w-full" onClick={checkout}>Place order · {money(subtotal)}</button></aside></div> : <div className="card mt-6 p-10 text-center"><ShoppingBag className="mx-auto text-secondary" size={32} /><h2 className="mt-3 font-display text-xl font-semibold">Your cart is waiting for a little green.</h2><Link href="/" className="btn-primary mt-5">Browse plants</Link></div>}</div>;
  }

  function Tracking() {
    if (!detail) return <LoadingOrError />;
    const isBooking = "serviceType" in detail;
    const status = String(detail.status ?? "PLACED");
    const steps = isBooking ? ["REQUESTED", "CONFIRMED", "IN_PROGRESS", "COMPLETED"] : ["PLACED", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED"];
    const current = steps.indexOf(status);
    const lines = Array.isArray(detail.items) ? detail.items as Array<{ quantity: number; product: Product }> : [];
    return <div className="mx-auto max-w-3xl"><p className="text-sm font-semibold uppercase tracking-widest text-accent">We’ll keep you posted</p><h1 className="mt-1 font-display text-3xl font-semibold">{isBooking ? "Visit tracking" : "Order tracking"}</h1><section className="card mt-6 p-5 md:p-7"><p className="mono text-sm text-on-surface-variant">#{id}</p><div className="mt-6 space-y-4">{steps.map((step, index) => <div key={step} className="flex items-center gap-3"><span className={`grid size-8 place-items-center rounded-full text-sm font-bold ${index <= current ? "bg-primary text-white" : "bg-surface-low text-secondary"}`}>{index < current ? "✓" : index + 1}</span><span className={index === current ? "font-semibold text-primary" : "text-on-surface-variant"}>{step.replaceAll("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</span></div>)}</div><p className="mt-5 rounded-xl bg-surface-low p-3 text-sm">Current status: <strong>{status.replaceAll("_", " ")}</strong> · Updates refresh automatically.</p></section>{lines.length > 0 && <div className="card mt-4 space-y-3 p-5">{lines.map((line) => <div key={line.product.id} className="flex justify-between text-sm"><span>{line.quantity} × {line.product.name}</span><span className="mono">{money(line.product.price * line.quantity)}</span></div>)}<p className="border-t border-surface-container pt-3 text-right font-semibold">Total · {money(Number(detail.totalAmount ?? 0))}</p></div>}</div>;
  }

  function Orders() {
    const orders = (dashboard?.orders ?? []) as Array<{ id: string; status: string; totalAmount: number; createdAt: string; items: Array<{ product: Product; quantity: number }> }>;
    const bookings = (dashboard?.bookings ?? []) as Array<{ id: string; status: string; serviceType: string; scheduledAt: string; hourlyRate: number; gardener: Gardener }>;
    return <div className="mx-auto max-w-4xl"><h1 className="font-display text-3xl font-semibold">Orders & visits</h1><div className="mt-5 flex gap-2"><button className={`rounded-full px-4 py-2 text-sm font-semibold ${ordersTab === "orders" ? "bg-primary text-white" : "bg-white text-secondary"}`} onClick={() => setOrdersTab("orders")}>Plant orders</button><button className={`rounded-full px-4 py-2 text-sm font-semibold ${ordersTab === "bookings" ? "bg-primary text-white" : "bg-white text-secondary"}`} onClick={() => setOrdersTab("bookings")}>Gardener visits</button></div><div className="mt-4 space-y-3">{ordersTab === "orders" ? orders.map((order) => <article key={order.id} className="card flex flex-wrap items-center justify-between gap-4 p-5"><div><p className="mono text-xs text-on-surface-variant">#{order.id.slice(-8)} · {new Date(order.createdAt).toLocaleDateString()}</p><h2 className="mt-1 font-display font-semibold">{order.items.map((item) => item.product.name).join(", ")}</h2><p className="mt-1 text-sm text-on-surface-variant">{order.status.replaceAll("_", " ")} · {money(order.totalAmount)}</p></div><Link href={`/tracking/${order.id}`} className="btn-secondary">Track order</Link></article>) : bookings.map((booking) => <article key={booking.id} className="card flex flex-wrap items-center justify-between gap-4 p-5"><div><p className="text-sm text-on-surface-variant">{new Date(booking.scheduledAt).toLocaleString()}</p><h2 className="mt-1 font-display font-semibold">{booking.serviceType} with {booking.gardener.name}</h2><p className="mt-1 text-sm text-on-surface-variant">{booking.status} · {money(booking.hourlyRate)}/hr</p></div><Link href={`/tracking/${booking.id}`} className="btn-secondary">Track visit</Link></article>)}
      {!notice && (ordersTab === "orders" ? orders.length === 0 : bookings.length === 0) && <p className="card p-8 text-center text-on-surface-variant">Nothing here yet. Your next green thing is just around the corner.</p>}</div></div>;
  }

  function Auth() {
    const submit = async (event: FormEvent) => {
      event.preventDefault();
      const result = await submitJson(`/api/auth/${registerMode ? "register" : "login"}`, "POST", { name: authName, email: authEmail, password: authPassword, role: authRole });
      if (result) {
        try { const me = await api<User>("/api/auth/me"); setUser(me); router.push(me.role === "ADMIN" ? "/admin" : me.role === "VENDOR" ? "/vendor" : "/profile"); }
        catch { router.push("/profile"); }
      }
    };
    const demoLogin = async (demo: typeof demoAccounts[number]) => {
      setAuthEmail(demo.email); setAuthPassword("password123");
      const result = await submitJson("/api/auth/login", "POST", { email: demo.email, password: "password123" });
      if (result) router.push(demo.role === "ADMIN" ? "/admin" : demo.role === "VENDOR" ? "/vendor" : "/profile");
    };
    return <div className="mx-auto grid max-w-4xl overflow-hidden rounded-2xl border border-outline-variant bg-white shadow-sm md:grid-cols-2"><div className="bg-primary p-7 text-white md:p-10"><Leaf size={30} /><h1 className="mt-7 font-display text-3xl font-semibold">Grow a little closer to home.</h1><p className="mt-3 leading-7 text-white/80">Find healthy plants from local nurseries and meet gardeners you can trust.</p><div className="mt-8 space-y-3">{demoAccounts.map((demo) => <button key={demo.email} onClick={() => void demoLogin(demo)} className="flex w-full items-center justify-between rounded-xl border border-white/20 px-4 py-3 text-left hover:bg-white/10"><span><strong>Try {demo.title} demo</strong><small className="block text-white/70">{demo.email}</small></span><ArrowRight size={17} /></button>)}</div></div><div className="p-7 md:p-10"><h2 className="font-display text-2xl font-semibold">{registerMode ? "Create your account" : "Welcome back"}</h2><div className="mt-4 flex gap-4 text-sm"><button className={!registerMode ? "font-bold text-primary" : "text-secondary"} onClick={() => setRegisterMode(false)}>Sign in</button><button className={registerMode ? "font-bold text-primary" : "text-secondary"} onClick={() => setRegisterMode(true)}>Register</button></div><form onSubmit={submit} className="mt-5 space-y-4">{registerMode && <label className="block text-sm font-semibold">Your name<input required minLength={2} className="input mt-2" value={authName} onChange={(e) => setAuthName(e.target.value)} /></label>}<label className="block text-sm font-semibold">Email<input required type="email" className="input mt-2" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} /></label><label className="block text-sm font-semibold">Password<input required type="password" minLength={8} className="input mt-2" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} /></label>{registerMode && <label className="block text-sm font-semibold">I’m joining as<select className="input mt-2" value={authRole} onChange={(e) => setAuthRole(e.target.value)}><option value="CUSTOMER">Customer</option><option value="VENDOR">Nursery / gardener partner</option></select></label>}<button disabled={busy} className="btn-primary w-full">{registerMode ? "Create account" : "Sign in"}</button></form></div></div>;
  }

  function Profile() {
    const profile = detail as unknown as User | null;
    if (!profile) return <LoadingOrError />;
    const prefs = { orderUpdates: true, gardenerReminders: true, seasonalTips: false, ...(profile.notificationPrefs ?? {}), ...(profilePrefs ?? {}) };
    return <div className="mx-auto max-w-2xl"><h1 className="font-display text-3xl font-semibold">Your profile</h1><p className="mt-2 text-on-surface-variant">{profile.email} · {profile.role.toLowerCase()}</p><form className="card mt-5 space-y-4 p-5 md:p-7" onSubmit={(event) => { event.preventDefault(); void submitJson("/api/users/me", "PATCH", { name: profileName ?? profile.name, address: profileAddress ?? profile.address, city: profileCity ?? profile.city, notificationPrefs: prefs }); }}><label className="block text-sm font-semibold">Name<input className="input mt-2" value={profileName ?? profile.name} onChange={(e) => setProfileName(e.target.value)} /></label><label className="block text-sm font-semibold">City<input className="input mt-2" value={profileCity ?? profile.city} onChange={(e) => setProfileCity(e.target.value)} /></label><label className="block text-sm font-semibold">Address<input className="input mt-2" value={profileAddress ?? profile.address} onChange={(e) => setProfileAddress(e.target.value)} /></label><h2 className="border-t border-surface-container pt-4 font-display text-lg font-semibold">Notification preferences</h2>{Object.entries(prefs).map(([key, value]) => <label key={key} className="flex items-center justify-between rounded-xl bg-surface-low p-3 text-sm"><span>{key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}</span><input type="checkbox" checked={value} onChange={(e) => setProfilePrefs({ ...prefs, [key]: e.target.checked })} /></label>)}<div className="flex flex-wrap gap-3"><button disabled={busy} className="btn-primary">Save profile</button><button type="button" className="btn-secondary" onClick={async () => { await api("/api/auth/logout", { method: "POST" }); setUser(null); router.push("/"); }}>Sign out</button></div></form></div>;
  }

  function Vendor() {
    const productsOwned = (dashboard?.products ?? []) as Product[];
    const bookingsOwned = (dashboard?.bookings ?? []) as Array<{ id: string; status: string; serviceType: string; scheduledAt: string; user: { name: string } }>;
    const ordersOwned = (dashboard?.orders ?? []) as Array<{ id: string; status: string; createdAt: string; user: { name: string }; items: Array<{ quantity: number; product: Product }> }>;
    const nursery = dashboard?.nursery as { name: string } | null | undefined;
    const gardener = dashboard?.gardener as (Gardener & { id: string }) | null | undefined;
    const updateBooking = async (bookingId: string, status: string) => {
      if (await submitJson(`/api/bookings/${bookingId}/status`, "PATCH", { status })) reload();
    };
    const updateProduct = async (product: Product, price: number, stockQty: number) => {
      if (await submitJson(`/api/products/${product.id}`, "PATCH", { price, stockQty })) reload();
    };
    const toggleSlot = async (slot: string) => {
      if (!gardener) return;
      const availableSlots = gardener.availableSlots.includes(slot) ? gardener.availableSlots.filter((item) => item !== slot) : [...gardener.availableSlots, slot];
      if (await submitJson(`/api/gardeners/${gardener.id}/status`, "PATCH", { availableSlots })) reload();
    };
    return <div><p className="text-sm font-semibold uppercase tracking-widest text-accent">Partner workspace</p><h1 className="mt-1 font-display text-3xl font-semibold">Vendor dashboard</h1><div className="mt-5 grid gap-3 sm:grid-cols-3"><div className="card p-5"><span className="text-sm text-secondary">Nursery</span><p className="mt-1 font-display font-semibold">{nursery?.name ?? "Gardener partner"}</p></div><div className="card p-5"><span className="text-sm text-secondary">Completed visit earnings</span><p className="mono mt-1 text-xl font-semibold">{money(Number(dashboard?.earnings ?? 0))}</p></div><div className="card p-5"><span className="text-sm text-secondary">Open visits</span><p className="mono mt-1 text-xl font-semibold">{bookingsOwned.filter((b) => b.status === "REQUESTED").length}</p></div></div>
      <section className="mt-8"><h2 className="font-display text-xl font-semibold">Incoming gardener visits</h2><div className="mt-3 space-y-3">{bookingsOwned.map((booking) => <article key={booking.id} className="card flex flex-wrap items-center justify-between gap-3 p-4"><div><h3 className="font-semibold">{booking.serviceType} · {booking.user.name}</h3><p className="mt-1 text-sm text-on-surface-variant">{new Date(booking.scheduledAt).toLocaleString()} · {booking.status}</p></div><div className="flex flex-wrap gap-2">{booking.status === "REQUESTED" && <><button className="btn-primary px-4 py-2 text-sm" onClick={() => void updateBooking(booking.id, "CONFIRMED")}>Accept</button><button className="btn-secondary" onClick={() => void updateBooking(booking.id, "CANCELLED")}>Decline</button></>}{booking.status === "CONFIRMED" && <button className="btn-primary px-4 py-2 text-sm" onClick={() => void updateBooking(booking.id, "IN_PROGRESS")}>Start visit</button>}{booking.status === "IN_PROGRESS" && <button className="btn-primary px-4 py-2 text-sm" onClick={() => void updateBooking(booking.id, "COMPLETED")}>Complete</button>}</div></article>)}{!bookingsOwned.length && <p className="card p-5 text-sm text-on-surface-variant">No upcoming visits at the moment.</p>}</div></section>
      <section className="mt-8"><h2 className="font-display text-xl font-semibold">Incoming plant orders</h2><div className="mt-3 space-y-3">{ordersOwned.map((order) => <article key={order.id} className="card flex flex-wrap items-center justify-between gap-3 p-4"><div><h3 className="font-semibold">{order.items.map((item) => `${item.quantity} × ${item.product.name}`).join(", ")}</h3><p className="mt-1 text-sm text-on-surface-variant">{order.user.name} · {new Date(order.createdAt).toLocaleDateString()} · {order.status}</p></div><Link href={`/tracking/${order.id}`} className="btn-secondary">View order</Link></article>)}{!ordersOwned.length && <p className="card p-5 text-sm text-on-surface-variant">No incoming orders yet.</p>}</div></section>
      <section className="mt-8"><h2 className="font-display text-xl font-semibold">Product inventory</h2><div className="mt-3 grid gap-3">{productsOwned.map((product) => <ProductEditor key={product.id} product={product} onSave={updateProduct} />)}{!productsOwned.length && <p className="card p-5 text-sm text-on-surface-variant">No products listed yet.</p>}</div></section>
      {gardener && <section className="mt-8"><h2 className="font-display text-xl font-semibold">Visit availability</h2><div className="mt-3 flex flex-wrap gap-2">{vendorSlotOptions.map((slot) => <button key={slot} onClick={() => void toggleSlot(slot)} className={`rounded-full border px-4 py-2 text-sm ${gardener.availableSlots.includes(slot) ? "border-primary bg-secondary-container text-primary" : "border-outline-variant bg-white text-secondary"}`}>{new Date(slot).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric" })} · {gardener.availableSlots.includes(slot) ? "Available" : "Off"}</button>)}</div></section>}
    </div>;
  }

  function Admin() {
    const pendingNurseries = (dashboard?.pendingNurseries ?? []) as Array<{ id: string; name: string; city: string; licenseId: string; owner: { name: string; email: string } }>;
    const pendingGardeners = (dashboard?.pendingGardeners ?? []) as Array<{ id: string; name: string; bio: string; user: { name: string; email: string } }>;
    const verify = async (applicationId: string, status: string) => { if (await submitJson(`/api/admin/vendors/${applicationId}/verify`, "PATCH", { status })) reload(); };
    return <div><p className="text-sm font-semibold uppercase tracking-widest text-accent">Platform overview</p><h1 className="mt-1 font-display text-3xl font-semibold">Admin dashboard</h1><div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-3">{[["Users", dashboard?.users], ["Products", dashboard?.products], ["Nurseries", dashboard?.nurseries], ["Gardeners", dashboard?.gardeners], ["Orders", dashboard?.orders], ["Bookings", dashboard?.bookings], ["Gross order value", money(Number(dashboard?.revenue ?? 0))]].map(([label, value]) => <div className="card p-5" key={String(label)}><p className="text-sm text-secondary">{String(label)}</p><p className="mono mt-2 text-xl font-semibold">{String(value ?? "—")}</p></div>)}</div><section className="mt-8"><h2 className="font-display text-xl font-semibold">Pending nursery applications</h2><div className="mt-3 space-y-3">{pendingNurseries.map((item) => <Application key={item.id} title={item.name} sub={`${item.owner.name} · ${item.owner.email} · ${item.city} · ${item.licenseId}`} onApprove={() => void verify(item.id, "APPROVED")} onReject={() => void verify(item.id, "REJECTED")} />)}{!pendingNurseries.length && <p className="card p-5 text-sm text-on-surface-variant">No nursery applications waiting for review.</p>}</div></section><section className="mt-8"><h2 className="font-display text-xl font-semibold">Pending gardener applications</h2><div className="mt-3 space-y-3">{pendingGardeners.map((item) => <Application key={item.id} title={item.name} sub={`${item.user.name} · ${item.user.email} · ${item.bio}`} onApprove={() => void verify(item.id, "APPROVED")} onReject={() => void verify(item.id, "REJECTED")} />)}{!pendingGardeners.length && <p className="card p-5 text-sm text-on-surface-variant">No gardener applications waiting for review.</p>}</div></section></div>;
  }

  const content = mode === "home" ? Home()
    : mode === "product" ? ProductDetail()
    : mode === "gardener" ? GardenerDetail()
    : mode === "booking" ? Booking()
    : mode === "cart" ? Cart()
    : mode === "tracking" ? Tracking()
    : mode === "orders" ? Orders()
    : mode === "auth" ? Auth()
    : mode === "profile" ? Profile()
    : mode === "vendor" ? Vendor()
    : Admin();

  return shell(content);
}

function LoadingOrError() {
  return <div className="card mx-auto max-w-2xl p-8 text-center text-on-surface-variant">Loading GreenNest details…</div>;
}

function ProductEditor({ product, onSave }: { product: Product; onSave: (product: Product, price: number, stock: number) => void }) {
  const [price, setPrice] = useState(String(product.price));
  const [stock, setStock] = useState(String(product.stockQty));
  return <form className="card flex flex-wrap items-center gap-3 p-4" onSubmit={(event) => { event.preventDefault(); const nextPrice = Number(price); const nextStock = Number(stock); if (nextPrice > 0 && nextStock >= 0) onSave(product, nextPrice, nextStock); }}>
    <Image src={product.imageUrl} alt="" width={56} height={56} className="size-14 rounded-lg object-cover" /><div className="min-w-36 flex-1"><strong>{product.name}</strong><p className="text-xs text-on-surface-variant">{product.category}</p></div>
    <label className="w-24 text-xs text-secondary">Price<input aria-label={`${product.name} price`} type="number" min="0.01" step="0.01" className="input mt-1 px-2 py-2" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
    <label className="w-24 text-xs text-secondary">Stock<input aria-label={`${product.name} stock`} type="number" min="0" step="1" className="input mt-1 px-2 py-2" value={stock} onChange={(e) => setStock(e.target.value)} /></label>
    <button className="btn-secondary">Save</button>
  </form>;
}

function Application({ title, sub, onApprove, onReject }: { title: string; sub: string; onApprove: () => void; onReject: () => void }) {
  return <article className="card flex flex-wrap items-center justify-between gap-3 p-4"><div className="min-w-0 flex-1"><h3 className="font-display font-semibold">{title}</h3><p className="mt-1 truncate text-sm text-on-surface-variant">{sub}</p></div><div className="flex gap-2"><button className="btn-primary px-4 py-2 text-sm" onClick={onApprove}>Approve</button><button className="btn-secondary" onClick={onReject}>Reject</button></div></article>;
}
