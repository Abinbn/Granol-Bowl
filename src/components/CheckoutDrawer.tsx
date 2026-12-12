import React, { useState } from 'react';
import {
  X,
  ArrowLeft,
  Check,
  Truck,
  Package,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { INGREDIENTS, MixSelection, NutritionSummary } from '../data/ingredients';

interface CheckoutDrawerProps {
  mode: 'nutrition' | 'checkout' | null;
  collapsed: boolean;
  selection: MixSelection;
  nutrition: NutritionSummary;
  customerName: string;
  onToggleCollapse: () => void;
  onLiveNameChange: (customerName: string) => void;
  onFocusNameInput: () => void;
  onBlurNameInput: () => void;
  onCloseNutrition: () => void;
  onEditMix: () => void;
  onOrderComplete: () => void;
}

export const CheckoutDrawer: React.FC<CheckoutDrawerProps> = ({
  mode,
  collapsed,
  selection,
  nutrition,
  customerName,
  onToggleCollapse,
  onLiveNameChange,
  onFocusNameInput,
  onBlurNameInput,
  onCloseNutrition,
  onEditMix,
  onOrderComplete,
}) => {
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [cityZip, setCityZip] = useState('');
  const [orderId, setOrderId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  if (!mode) return null;

  const activeItems = INGREDIENTS.filter((item) => (selection[item.id] || 0) > 0);
  const shippingFee = nutrition.totalPrice >= 12 ? 0 : 3.95;
  const grandTotal = nutrition.totalPrice + shippingFee;

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !address.trim() || !cityZip.trim()) {
      setErrorMsg('Please enter your name, street address, and city/postal code.');
      return;
    }
    setErrorMsg('');
    const generated = `HG-${Math.floor(1000 + Math.random() * 9000)}`;
    setOrderId(generated);
  };

  const handleResetAndClose = () => {
    setOrderId(null);
    onOrderComplete();
  };

  // Nutrition Breakdown Drawer (non-checkout)
  if (mode === 'nutrition') {
    return (
      <aside
        className="fixed top-16 sm:top-20 right-3 sm:right-6 bottom-3 sm:bottom-6 z-40 w-[calc(100vw-24px)] sm:w-[390px] bg-[#FCF9F4]/[0.97] border border-[#D8CBB8] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        aria-label="Nutrition facts"
      >
        <div className="px-5 py-4 border-b border-[#E8DEC8] flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#221C18]">
              Nutritional Breakdown
            </h2>
            <p className="text-xs text-[#6E5C4B]">
              {nutrition.totalWeightGrams}g custom batch · {nutrition.totalServings} servings
            </p>
          </div>
          <button
            type="button"
            onClick={onCloseNutrition}
            aria-label="Close nutrition panel"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5A4A3C] hover:bg-[#EFE5D7] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto thin-scroll px-5 py-4 space-y-5">
          <section className="rounded-xl border border-[#DFD3C1] bg-white/85 p-4 space-y-3">
            <div className="flex items-baseline justify-between border-b border-[#EAE0D0] pb-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#6E5C4B]">
                Nutrition Facts
              </span>
              <span className="font-mono-num text-xl font-semibold text-[#221C18]">
                {nutrition.totalCalories} kcal
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <div className="font-mono-num text-sm font-semibold text-[#221C18]">
                  {nutrition.totalProtein}g
                </div>
                <div className="text-[11px] text-[#6E5C4B]">Protein</div>
              </div>
              <div>
                <div className="font-mono-num text-sm font-semibold text-[#221C18]">
                  {nutrition.totalCarbs}g
                </div>
                <div className="text-[11px] text-[#6E5C4B]">Carbs</div>
              </div>
              <div>
                <div className="font-mono-num text-sm font-semibold text-[#221C18]">
                  {nutrition.totalFat}g
                </div>
                <div className="text-[11px] text-[#6E5C4B]">Healthy Fats</div>
              </div>
            </div>

            <div className="pt-2 border-t border-[#EAE0D0] flex items-center justify-between text-xs text-[#5A4A3C]">
              <span>
                Dietary Fiber: <strong className="font-mono-num">{nutrition.totalFiber}g</strong>
              </span>
              <span>
                Natural Sugar: <strong className="font-mono-num">{nutrition.totalSugar}g</strong>
              </span>
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-[#5A4A3C]">Ingredients Inside</h3>
            {activeItems.length === 0 ? (
              <p className="text-xs text-[#7D6854] py-3">
                Your ceramic bowl is empty. Click ingredients around the bowl to build your blend.
              </p>
            ) : (
              <ul className="divide-y divide-[#EAE0D0] border border-[#E5DAC8] rounded-xl bg-white/75 px-3">
                {activeItems.map((item) => {
                  const qty = selection[item.id] || 0;
                  return (
                    <li
                      key={item.id}
                      className="py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: item.primaryColor }}
                        />
                        <span className="font-medium text-[#221C18] truncate">{item.name}</span>
                        <span className="font-mono-num text-[#6E5C4B]">×{qty}</span>
                      </div>
                      <div className="font-mono-num text-[#5A4A3C] shrink-0">
                        {item.calories * qty} kcal · ${(item.price * qty).toFixed(2)}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </aside>
    );
  }

  // Collapsed Checkout Bottom Bar (preserves sealed carton without re-stirring!)
  if (collapsed) {
    return (
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[94vw] max-w-[540px] flex items-center justify-between gap-3 px-4 py-2.5 bg-[#FCF9F4]/[0.96] border border-[#D8CBB8] rounded-2xl shadow-xl">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#221C18] truncate">
            {orderId ? `Order #${orderId} Confirmed` : 'Your hola Granola Carton'}
          </div>
          <div className="text-[11px] text-[#6E5C4B] font-mono-num truncate">
            {nutrition.totalWeightGrams}g · ${grandTotal.toFixed(2)} · Click carton to flip
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!orderId && (
            <button
              type="button"
              onClick={onEditMix}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-[#A45D23] hover:bg-[#F3E8D8] cursor-pointer"
            >
              Edit Mix
            </button>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2A211B] text-[#FCF9F4] text-xs font-semibold hover:bg-[#3F3128] cursor-pointer"
          >
            <ChevronUp className="w-3.5 h-3.5" />
            <span>{orderId ? 'Order Details' : 'Checkout Form'}</span>
          </button>
        </div>
      </div>
    );
  }

  // Expanded Collapsible Bottom Checkout Drawer (with Collapse Down button instead of Close!)
  return (
    <aside
      className="fixed bottom-0 left-1/2 -translate-x-1/2 z-40 w-[96vw] max-w-[560px] max-h-[68vh] bg-[#FCF9F4]/[0.98] border border-b-0 border-[#D8CBB8] rounded-t-2xl shadow-2xl flex flex-col overflow-hidden"
      aria-label="Order custom granola"
    >
      {/* Header with Collapse Down button */}
      <div className="px-5 py-3.5 border-b border-[#E8DEC8] flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base sm:text-lg font-semibold text-[#221C18]">
            {orderId ? 'Order Confirmed' : 'Your hola Granola Pouch'}
          </h2>
          <p className="text-[11px] text-[#6E5C4B]">
            {nutrition.totalWeightGrams}g batch · Click carton to flip or click name box on back
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!orderId && (
            <button
              type="button"
              onClick={onEditMix}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-[#A45D23] hover:bg-[#F3E8D8] cursor-pointer"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Edit Mix</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse checkout drawer"
            title="Hide drawer to view carton"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EFE5D7] text-[#3F3128] hover:bg-[#E4D5C0] text-[11px] font-medium cursor-pointer"
          >
            <ChevronDown className="w-3.5 h-3.5" />
            <span>Hide</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto thin-scroll px-5 py-4 space-y-4">
        {orderId ? (
          <div className="space-y-4 py-1">
            <div className="p-4 rounded-xl bg-[#F3ECE0] border border-[#D8CBB8] space-y-2">
              <div className="flex items-center gap-2 text-[#2E5E3E] text-sm font-semibold">
                <Check className="w-4 h-4" />
                <span>Order #{orderId} Confirmed</span>
              </div>
              <p className="text-xs text-[#4A3C31] leading-relaxed">
                Your sealed custom hola Granola carton ({nutrition.totalWeightGrams}g) is queued
                for small-batch roasting and delivery to{' '}
                <strong className="font-handwriting text-base">{customerName}</strong> at{' '}
                {address}, {cityZip}.
              </p>
            </div>

            <div className="space-y-2 text-xs text-[#4A3C31] border-t border-[#E8DEC8] pt-3">
              <div className="flex justify-between">
                <span>Custom Blend Total</span>
                <span className="font-mono-num">${nutrition.totalPrice.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Doorstep Delivery</span>
                <span className="font-mono-num">
                  {shippingFee === 0 ? 'Free' : `$${shippingFee.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-sm text-[#221C18] pt-2 border-t border-[#E8DEC8]">
                <span>Total Paid</span>
                <span className="font-mono-num">${grandTotal.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetAndClose}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-[#2A211B] text-[#FCF9F4] hover:bg-[#3F3128] cursor-pointer transition-colors"
            >
              Craft Another Blend
            </button>
          </div>
        ) : (
          <>
            {/* Compact Nutrition + Ingredients Summary */}
            <section className="rounded-xl border border-[#DFD3C1] bg-white/85 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono-num font-semibold text-[#221C18]">
                {nutrition.totalCalories} kcal · {nutrition.totalProtein}g protein ·{' '}
                {nutrition.totalFiber}g fiber
              </span>
              <span className="text-[11px] text-[#6E5C4B] truncate max-w-full">
                {activeItems.map((i) => `${i.shortName} ×${selection[i.id]}`).join(' · ')}
              </span>
            </section>

            {/* Delivery Checkout Form (no custom pouch label field!) */}
            <form id="hola-checkout-form" onSubmit={handleSubmitOrder} className="space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[#5A4A3C]">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5" />
                  <span>Doorstep Delivery Details</span>
                </span>
                <span className="text-[11px] font-normal text-[#7D6854]">
                  {shippingFee === 0 ? 'Free shipping unlocked' : 'Free shipping at $12+'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#5A4A3C] mb-1">
                    Your Name (writes on back of carton)
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onFocus={onFocusNameInput}
                    onBlur={onBlurNameInput}
                    onChange={(e) => {
                      onFocusNameInput();
                      onLiveNameChange(e.target.value);
                    }}
                    placeholder="Elena Alvarez"
                    className="w-full px-3 py-1.5 rounded-xl border border-[#D8CBB8] bg-white font-handwriting text-xl text-[#221C18] focus:outline-none focus:border-[#A45D23]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#5A4A3C] mb-1">
                    Email (Receipt)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="elena@example.com"
                    className="w-full px-3 py-2 rounded-xl border border-[#D8CBB8] bg-white text-xs text-[#221C18] focus:outline-none focus:border-[#A45D23]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#5A4A3C] mb-1">
                    Street Address
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="742 Sunlit Terrace, Apt 3B"
                    className="w-full px-3 py-2 rounded-xl border border-[#D8CBB8] bg-white text-xs text-[#221C18] focus:outline-none focus:border-[#A45D23]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#5A4A3C] mb-1">
                    City & Postal Code
                  </label>
                  <input
                    type="text"
                    required
                    value={cityZip}
                    onChange={(e) => setCityZip(e.target.value)}
                    placeholder="Portland, OR 97209"
                    className="w-full px-3 py-2 rounded-xl border border-[#D8CBB8] bg-white text-xs text-[#221C18] focus:outline-none focus:border-[#A45D23]"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs text-[#B33939]" role="alert">
                  {errorMsg}
                </p>
              )}
            </form>
          </>
        )}
      </div>

      {/* Footer CTA */}
      {!orderId && (
        <div className="px-5 py-3 border-t border-[#E8DEC8] bg-[#F7F1E7] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs text-[#5A4A3C]">
            <span>
              Blend (${nutrition.totalPrice.toFixed(2)}) + Delivery (
              {shippingFee === 0 ? 'Free' : `$${shippingFee.toFixed(2)}`})
            </span>
            <span className="font-mono-num text-sm font-semibold text-[#221C18]">
              ${grandTotal.toFixed(2)}
            </span>
          </div>
          <button
            type="submit"
            form="hola-checkout-form"
            className="inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl text-xs font-semibold bg-[#2A211B] text-[#FCF9F4] hover:bg-[#3F3128] active:scale-[0.99] transition-all cursor-pointer shrink-0"
          >
            <Package className="w-4 h-4" />
            <span>Place Custom Order — ${grandTotal.toFixed(2)}</span>
          </button>
        </div>
      )}
    </aside>
  );
};
