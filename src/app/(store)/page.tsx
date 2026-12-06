"use client";
import { useState, useEffect, type FormEvent } from "react";
import { supabase } from "@/lib/supabase/client";
import {
  Phone,
  User,
  Check,
  LogOut,
  ArrowRight,
  History,
  X,
  Menu,
  Heart,
  Gift,
  Sparkles,
} from "lucide-react";

interface Customer {
  id: string;
  name: string;
  phone: string;
}

/**
 * Supabase relationship results can be returned as a single object,
 * an array, or null depending on the relationship cardinality.
 * Normalize them before using array methods such as map() or some().
 */
function asArray<T>(value: T | T[] | null | undefined): T[] {
  if (Array.isArray(value)) return value;
  return value == null ? [] : [value];
}

export default function StorefrontPage() {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const [showHistory, setShowHistory] = useState(false);
  const [customerOrders, setCustomerOrders] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Restore the existing customer session
  useEffect(() => {
    const saved = localStorage.getItem("cake_customer");

    if (saved) {
      try {
        setCustomer(JSON.parse(saved));
      } catch (error) {
        console.error("Customer session error:", error);
        localStorage.removeItem("cake_customer");
      }
    }

    setAuthReady(true);
  }, []);

  // Customer login and registration
  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError("");

    const cleanPhone = phone.trim();

    if (!/^\d{10}$/.test(cleanPhone)) {
      setAuthError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setAuthLoading(true);

    try {
      const { data: found, error: lookupError } = await supabase
        .from("customers")
        .select("*")
        .eq("phone", cleanPhone)
        .maybeSingle();

      if (lookupError) throw lookupError;

      let customerData = found;

      if (!customerData) {
        if (!isRegistering) {
          setIsRegistering(true);
          setAuthLoading(false);
          return;
        }

        if (!name.trim()) {
          setAuthError("Please enter your full name.");
          setAuthLoading(false);
          return;
        }

        const { data: created, error: createError } = await supabase
          .from("customers")
          .insert([
            {
              phone: cleanPhone,
              name: name.trim(),
            },
          ])
          .select()
          .single();

        if (createError) throw createError;

        customerData = created;
      }

      localStorage.setItem(
        "cake_customer",
        JSON.stringify(customerData)
      );

      setCustomer(customerData);
      setPhone("");
      setName("");
      setIsRegistering(false);
      setAuthError("");
    } catch (err: any) {
      console.error("Customer authentication error:", err);
      setAuthError(err.message || "Authentication failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  // Customer logout
  const handleLogout = () => {
    localStorage.removeItem("cake_customer");

    setCustomer(null);
    setShowHistory(false);
    setCustomerOrders([]);
    setShowMobileMenu(false);
  };

  // Fetch previous orders
  const fetchOrderHistory = async () => {
    if (!customer) return;

    setHistoryLoading(true);
    setShowHistory(true);

    try {
      const { data, error } = await supabase
        .from("orders")
        .select(`
          id,
          status,
          total_amount,
          payment_mode,
          created_at,
          batches!orders_batch_id_fkey (
            name,
            cutoff_date,
            date
          ),
          order_items (
            quantity,
            unit_price,
            cakes (
              name
            ),
            cake_variants (
              weight,
              egg_type
            )
          ),
          payments (
            id,
            screenshot_url,
            payment_mode,
            amount,
            status
          )
        `)
        .eq("customer_id", customer.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setCustomerOrders(data || []);
    } catch (err: any) {
      console.error("Order history fetch error:", err);
      alert("Failed to load order history. Please try again.");
    } finally {
      setHistoryLoading(false);
    }
  };

  // Wait until local customer session is checked
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFFBE9]">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-[#8F0500] border-t-transparent" />
          <p className="font-serif text-xl text-[#562400]">
            Preparing something sweet...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFBE9] text-[#562400] selection:bg-[#8F0500] selection:text-[#FFFBE9]">

      {/* HEADER */}
      <header className="sticky top-0 z-40 border-b border-[#562400]/10 bg-[#FFFBE9]/95 backdrop-blur-md">
        <div className="relative mx-auto flex min-h-[68px] max-w-[1400px] items-center justify-between gap-2 px-3 sm:px-5 lg:h-[76px] lg:px-10">

          {/* Mobile Menu */}
          <button
            type="button"
            onClick={() => setShowMobileMenu((open) => !open)}
            aria-label="Toggle navigation menu"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#562400]/15 text-[#044529] transition-colors hover:bg-[#FFECC5] lg:hidden"
          >
            {showMobileMenu ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>

          {/* Logo */}
          <a
            href="#"
            className="min-w-0 flex-1 text-center lg:absolute lg:left-1/2 lg:flex-none lg:-translate-x-1/2"
          >
            <span className="block whitespace-nowrap font-serif text-[18px] font-black leading-[0.9] tracking-[-0.07em] text-[#044529] min-[380px]:text-[21px] sm:text-[25px] lg:text-[30px]">
              CAKE FIESTA
            </span>

            <span className="mt-1.5 hidden whitespace-nowrap text-[7px] font-semibold uppercase tracking-[0.2em] text-[#562400] min-[380px]:block sm:text-[8px] sm:tracking-[0.34em]">
              SHC Altar Angels · Christmas 2026
            </span>
          </a>

          {/* Customer Actions */}
          <div className="ml-auto flex shrink-0 items-center justify-end gap-2 sm:gap-3 lg:gap-6">

            {customer ? (
              <>
                <button
                  onClick={fetchOrderHistory}
                  className="hidden items-center gap-2 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.13em] hover:text-[#8F0500] sm:flex"
                >
                  <History className="h-4 w-4" />
                  Orders
                </button>

                <div className="flex max-w-[125px] items-center gap-1.5 rounded-full bg-[#FFECC5] px-2 py-2 text-[10px] sm:max-w-none sm:gap-2 sm:px-3 sm:text-[11px]">
                  <User className="h-3.5 w-3.5 shrink-0 text-[#044529]" />

                  <span className="max-w-[52px] truncate font-semibold sm:max-w-[90px]">
                    {customer.name}
                  </span>

                  <button
                    onClick={handleLogout}
                    title="Logout"
                    aria-label="Logout"
                    className="ml-0.5 shrink-0 text-[#562400]/60 hover:text-[#8F0500]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <a
                href="#signin"
                className="whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.08em] hover:text-[#8F0500] sm:text-[10px] sm:tracking-[0.13em]"
              >
                Sign in
              </a>
            )}
          </div>
        </div>

        {/* Mobile Navigation */}
        {showMobileMenu && (
          <nav className="border-t border-[#562400]/10 bg-[#FFFBE9] px-4 py-3 shadow-lg lg:hidden">
            <div className="mx-auto flex max-w-[1400px] flex-col">

              {customer && (
                <button
                  onClick={() => {
                    setShowMobileMenu(false);
                    fetchOrderHistory();
                  }}
                  className="flex items-center gap-2 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-[#562400]"
                >
                  <History className="h-4 w-4" />
                  Order history
                </button>
              )}

              {!customer && (
                <a
                  href="#signin"
                  onClick={() => setShowMobileMenu(false)}
                  className="py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#562400]"
                >
                  Customer sign in
                </a>
              )}
            </div>
          </nav>
        )}
      </header>

      {/* ORDER HISTORY MODAL */}
      {showHistory && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#562400]/60 p-4 backdrop-blur-sm">

          <div className="max-h-[85vh] w-full max-w-xl space-y-6 overflow-y-auto rounded-[28px] border border-[#562400]/10 bg-[#FFFBE9] p-6 shadow-2xl md:p-8">

            {/* Modal Heading */}
            <div className="flex items-center justify-between border-b border-[#562400]/15 pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8F0500]">
                  Your account
                </p>

                <h3 className="mt-1 font-serif text-3xl text-[#562400]">
                  Order history
                </h3>
              </div>

              <button
                onClick={() => setShowHistory(false)}
                aria-label="Close order history"
                className="rounded-full p-2 hover:bg-[#FFECC5]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Loading */}
            {historyLoading ? (
              <p className="py-8 text-center text-sm text-[#562400]/60">
                Loading your orders...
              </p>
            ) : customerOrders.length === 0 ? (
              <div className="py-8 text-center">
                <History className="mx-auto h-8 w-8 text-[#044529]/40" />

                <p className="mt-3 font-serif text-xl font-bold text-[#044529]">
                  No previous orders found.
                </p>

                <p className="mt-2 text-xs text-[#562400]/60">
                  Your previous orders will appear here.
                </p>
              </div>
            ) : (

              /* Order List */
              <div className="space-y-4">

                {customerOrders.map((ord) => (

                  <div
                    key={ord.id}
                    className="space-y-3 rounded-2xl border border-[#562400]/10 bg-[#FFECC5]/40 p-5"
                  >

                    {/* Order Information */}
                    <div className="flex items-start justify-between gap-3 text-xs">
                      <div>
                        <span className="font-bold">
                          Order ID: {ord.id.slice(0, 8)}...
                        </span>

                        <span className="mt-1 block text-[#562400]/60">
                          Date: {new Date(ord.created_at).toLocaleDateString("en-IN")}
                        </span>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-[9px] font-bold uppercase tracking-wider ${
                          ord.status === "verified"
                            ? "bg-[#044529]/10 text-[#044529]"
                            : "border border-[#562400]/10 bg-[#FFFBE9] text-[#562400]"
                        }`}
                      >
                        {ord.status}
                      </span>
                    </div>

                    {/* Delivery Batch */}
                    {ord.batches && (
                      <div className="rounded-xl border border-[#562400]/10 bg-[#FFFBE9] p-3 text-xs text-[#562400]/70">
                        <strong className="text-[#562400]">
                          Delivery batch:
                        </strong>{" "}
                        {ord.batches.name}
                        {" · "}
                        Cutoff: {ord.batches.cutoff_date}
                      </div>
                    )}

                    {/* Payment Mode */}
                    <div className="text-xs font-semibold text-[#562400]">
                      Payment Mode:{" "}
                      <span className="uppercase text-[#8F0500]">
                        {ord.payment_mode || "UPI"}
                      </span>
                    </div>

                    {/* Order Items */}
                    <div className="space-y-2 border-t border-[#562400]/10 pt-3">

                      {asArray<any>(ord.order_items).map((item: any, idx: number) => {

                        const isEggless =
                          item.cake_variants?.egg_type &&
                          item.cake_variants.egg_type.toLowerCase() === "eggless";

                        return (
                          <div
                            key={idx}
                            className="flex justify-between gap-3 text-xs"
                          >
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">

                                <span className="font-bold">
                                  {item.cakes?.name || "Cake"}
                                </span>

                                {item.cake_variants?.egg_type && (
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider ${
                                      isEggless
                                        ? "bg-[#044529]/10 text-[#044529]"
                                        : "bg-[#8F0500]/10 text-[#8F0500]"
                                    }`}
                                  >
                                    {item.cake_variants.egg_type}
                                  </span>
                                )}
                              </div>

                              <span className="block text-[11px] text-[#562400]/60">
                                {item.cake_variants?.weight || "Standard"}
                                {" × "}
                                {item.quantity}
                              </span>
                            </div>

                            <span className="font-semibold tabular-nums">
                              ₹{(Number(item.unit_price) * Number(item.quantity)).toFixed(2)}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Payment Screenshot */}
                    {asArray<any>(ord.payments).some((payment: any) => payment.screenshot_url) && (
                      <div className="border-t border-[#562400]/10 pt-3">
                        <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#562400]/70">
                          Payment proof
                        </p>

                        {asArray<any>(ord.payments).map((payment: any) =>
                          payment.screenshot_url ? (
                            <a
                              key={payment.id}
                              href={payment.screenshot_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 rounded-lg bg-[#044529]/10 px-3 py-2 text-[10px] font-bold text-[#044529] hover:bg-[#044529]/20"
                            >
                              View payment screenshot
                              <ArrowRight className="h-3 w-3" />
                            </a>
                          ) : null
                        )}
                      </div>
                    )}

                    {/* Total */}
                    <div className="flex justify-between border-t border-[#562400]/10 pt-3 text-sm font-bold">
                      <span>Total amount</span>

                      <span className="text-[#8F0500]">
                        ₹{Number(ord.total_amount).toFixed(2)}
                      </span>
                    </div>

                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <main>

        {/* SALE CLOSED ANNOUNCEMENT */}
        <section className="relative mx-auto flex min-h-[75vh] max-w-[1400px] items-center justify-center overflow-hidden px-5 py-16 md:py-24">

          {/* Background Decorations */}
          <div className="pointer-events-none absolute -left-32 -top-20 h-80 w-80 rounded-full bg-[#044529]/10 blur-3xl" />

          <div className="pointer-events-none absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-[#8F0500]/10 blur-3xl" />

          <div className="relative w-full max-w-3xl text-center">

            {/* Christmas Icon */}
            <div className="relative mx-auto mb-9 flex h-24 w-24 items-center justify-center rounded-full border border-[#562400]/10 bg-[#FFECC5]">
              <Gift className="h-11 w-11 text-[#8F0500]" />

              <Sparkles className="absolute -right-2 -top-2 h-7 w-7 text-[#044529]" />

              <Sparkles className="absolute -bottom-1 -left-3 h-5 w-5 text-[#8F0500]" />
            </div>

            {/* Heading */}
            <p className="mb-5 text-[10px] font-bold uppercase tracking-[0.3em] text-[#8F0500]">
              Christmas 2026 · That's a wrap!
            </p>

            <h1 className="font-serif text-5xl font-black leading-[1.05] tracking-tight text-[#044529] sm:text-7xl">
              Cake Sale
              <span className="block text-[#8F0500]">
                is Over!
              </span>
            </h1>

            <div className="mx-auto my-8 h-px w-20 bg-[#8F0500]/40" />

            {/* Thank You Message */}
            <p className="mx-auto max-w-xl font-serif text-xl leading-relaxed text-[#562400] sm:text-2xl">
              Every cake shared, every order placed, and every smile made this Christmas a little sweeter.
            </p>

            <p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-[#562400]/70 sm:text-base">
              A heartfelt thank you to everyone who supported our Christmas Cake Fiesta. Your love, generosity and overwhelming support made this initiative truly special. We are grateful to every person who was a part of it.
            </p>

            {/* Next Year Message */}
            <div className="mt-10 rounded-2xl border border-[#562400]/10 bg-[#FFECC5]/60 px-6 py-9 sm:px-10">

              <Heart className="mx-auto mb-4 h-7 w-7 fill-[#8F0500] text-[#8F0500]" />

              <h2 className="font-serif text-3xl font-bold text-[#044529] sm:text-4xl">
                We'll Meet Again Next Year!
              </h2>

              <p className="mt-3 text-xs leading-6 text-[#562400]/70 sm:text-sm">
                Until then, may your homes be filled with happiness, your hearts with love, and your celebrations with sweetness.
              </p>

            </div>

            {/* Customer Order History */}
            {customer && (
              <div className="mt-9 space-y-4">

                <p className="text-xs text-[#562400]/60">
                  Hello, {customer.name}! You can still access your previous orders.
                </p>

                <button
                  onClick={fetchOrderHistory}
                  className="inline-flex items-center justify-center gap-3 rounded-md bg-[#044529] px-8 py-4 text-[10px] font-bold uppercase tracking-[0.15em] text-[#FFFBE9] transition hover:bg-[#033620]"
                >
                  <History className="h-4 w-4" />
                  View My Order History
                  <ArrowRight className="h-4 w-4" />
                </button>

              </div>
            )}

            {/* Sign In Prompt */}
            {!customer && (
              <div className="mt-9">
                <a
                  href="#signin"
                  className="inline-flex items-center justify-center gap-3 rounded-md bg-[#044529] px-8 py-4 text-[10px] font-bold uppercase tracking-[0.15em] text-[#FFFBE9] transition hover:bg-[#033620]"
                >
                  Customer Sign In
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            )}

          </div>
        </section>

        {/* CUSTOMER LOGIN / REGISTRATION */}
        {!customer && (
          <section
            id="signin"
            className="mx-auto max-w-3xl scroll-mt-28 px-5 py-16 md:py-20"
          >

            <div className="grid overflow-hidden rounded-[26px] border border-[#562400]/10 bg-[#FFECC5]/60 md:grid-cols-[0.8fr_1.2fr]">

              {/* Left Panel */}
              <div className="flex flex-col justify-center bg-[#044529] p-7 text-[#FFFBE9] md:p-9">

                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#FFECC5]">
                  Your festive memories
                </p>

                <h2 className="mt-3 font-serif text-3xl font-bold leading-tight">
                  Your orders, always close at hand.
                </h2>

                <p className="mt-3 text-xs leading-5 text-[#FFFBE9]/75">
                  Sign in using your registered mobile number to view your previous Cake Fiesta orders and payment details.
                </p>

              </div>

              {/* Right Panel */}
              <div className="p-7 md:p-9">

                <h3 className="font-serif text-2xl font-bold text-[#562400]">
                  Customer Sign In
                </h3>

                <p className="mb-6 mt-2 text-xs leading-5 text-[#562400]/65">
                  Enter your 10-digit mobile number to continue.
                </p>

                {/* Error Message */}
                {authError && (
                  <div className="mb-4 rounded-xl border border-[#8F0500]/20 bg-[#8F0500]/10 p-3 text-xs text-[#8F0500]">
                    {authError}
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4">

                  {/* Mobile Number */}
                  <div>

                    <label className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.13em] text-[#562400]">
                      <Phone className="h-3.5 w-3.5 text-[#044529]" />
                      Mobile number
                    </label>

                    <div className="flex">

                      <span className="inline-flex items-center rounded-l-xl border border-r-0 border-[#562400]/15 bg-[#FFFBE9] px-4 text-xs text-[#562400]/60">
                        +91
                      </span>

                      <input
                        type="tel"
                        required
                        maxLength={10}
                        placeholder="9876543210"
                        value={phone}
                        onChange={(e) =>
                          setPhone(
                            e.target.value.replace(/\D/g, "").slice(0, 10)
                          )
                        }
                        className="w-full rounded-r-xl border border-[#562400]/15 bg-[#FFFBE9] p-3.5 text-sm tabular-nums outline-none focus:border-[#044529]"
                      />

                    </div>
                  </div>

                  {/* Registration Name */}
                  {isRegistering && (
                    <div>

                      <label className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.13em] text-[#562400]">
                        <User className="h-3.5 w-3.5 text-[#044529]" />
                        Full name
                      </label>

                      <input
                        type="text"
                        required
                        placeholder="Your full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-xl border border-[#562400]/15 bg-[#FFFBE9] p-3.5 text-sm outline-none focus:border-[#044529]"
                      />

                    </div>
                  )}

                  {/* Submit */}
                  <button
                    type="submit"
                    disabled={authLoading || phone.length !== 10}
                    className="flex w-full items-center justify-center gap-3 rounded-md bg-[#8F0500] py-4 text-[10px] font-bold uppercase tracking-[0.15em] text-[#FFFBE9] transition hover:bg-[#720400] disabled:opacity-40"
                  >
                    {authLoading
                      ? "Please wait..."
                      : isRegistering
                      ? "Complete registration"
                      : "Continue with phone"}

                    <ArrowRight className="h-4 w-4" />
                  </button>

                </form>

                {isRegistering && (
                  <p className="mt-4 text-center text-[10px] text-[#562400]/60">
                    New customer? Complete registration to access your account.
                  </p>
                )}

              </div>
            </div>
          </section>
        )}

        {/* LOGGED-IN CUSTOMER ACCOUNT SECTION */}
        {customer && (
          <section className="mx-auto max-w-3xl px-5 pb-20">

            <div className="rounded-2xl border border-[#562400]/10 bg-[#FFECC5]/40 p-6 text-center">

              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#044529]/10">
                <Check className="h-6 w-6 text-[#044529]" />
              </div>

              <h3 className="mt-4 font-serif text-2xl font-bold text-[#044529]">
                You're all set!
              </h3>

              <p className="mt-2 text-xs text-[#562400]/65">
                Your Cake Fiesta account and previous order records remain accessible.
              </p>

              <button
                onClick={fetchOrderHistory}
                className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#8F0500] px-6 py-3 text-[10px] font-bold uppercase tracking-wider text-[#FFFBE9] hover:bg-[#720400]"
              >
                <History className="h-4 w-4" />
                View Order History
              </button>

            </div>
          </section>
        )}

      </main>

      {/* FOOTER */}
      <footer className="bg-[#562400] px-5 py-10 text-[#FFFBE9] md:px-10">

        <div className="mx-auto grid max-w-[1400px] gap-8 md:grid-cols-[1.2fr_1fr_1fr] md:items-end">

          <div>

            <p className="font-serif text-3xl font-black tracking-[-0.04em]">
              CAKE FIESTA
            </p>

            <p className="mt-2 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#FFECC5]">
              Sacred Heart Church Bhayandar Altar Angels · Christmas 2026
            </p>

          </div>

          <div className="md:col-span-2 md:text-right">

            <p className="font-serif text-lg">
              Thank you for making Christmas sweeter!
            </p>

            <p className="mt-2 text-[9px] text-[#FFFBE9]/50">
              © 2026 Cake Fiesta · Sacred Heart Church Bhayandar
            </p>

          </div>

        </div>
      </footer>

    </div>
  );
}
