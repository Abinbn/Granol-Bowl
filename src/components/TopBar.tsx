import React from 'react';
import { RotateCcw, Volume2, VolumeX, ShoppingBag, BarChart3 } from 'lucide-react';
import { CheckoutStage } from '../three/GranolaSceneManager';
import { NutritionSummary } from '../data/ingredients';

interface TopBarProps {
  checkoutStage: CheckoutStage;
  nutrition: NutritionSummary;
  muted: boolean;
  onReset: () => void;
  onToggleMute: () => void;
  onOpenNutrition: () => void;
  onContinueCheckout: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  checkoutStage,
  nutrition,
  muted,
  onReset,
  onToggleMute,
  onOpenNutrition,
  onContinueCheckout,
}) => {
  const isCheckoutActive = checkoutStage !== 'idle';
  const hasItems = nutrition.totalServings > 0;

  return (
    <header className="fixed top-0 left-0 right-0 z-30 px-4 sm:px-6 pt-3 sm:pt-4 pointer-events-none">
      <div className="mx-auto max-w-6xl bg-[#FCF9F4]/[0.93] border border-[#DFD3C1] rounded-2xl px-4 sm:px-6 py-2.5 shadow-sm flex items-center justify-between gap-4 sm:gap-8 pointer-events-auto">
        {/* Zone 1: Single-element Brand Wordmark */}
        <span className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#221C18] whitespace-nowrap shrink-0">
          hola Granola
        </span>

        {/* Zone 2: Concise single-line utility links/buttons */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-[#5A4A3C]">
          <button
            type="button"
            onClick={onOpenNutrition}
            className="inline-flex items-center gap-1.5 py-1 hover:text-[#221C18] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Nutrition</span>
          </button>

          <button
            type="button"
            disabled={!hasItems || isCheckoutActive}
            onClick={onReset}
            className="inline-flex items-center gap-1.5 py-1 hover:text-[#221C18] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear Bowl</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute kitchen sounds' : 'Mute kitchen sounds'}
            className="inline-flex items-center gap-1.5 py-1 hover:text-[#221C18] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{muted ? 'Muted' : 'Sound'}</span>
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-2 text-xs text-[#6B5A48] font-mono-num whitespace-nowrap">
            <span>{nutrition.totalCalories} kcal</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#221C18]">
              ${nutrition.totalPrice.toFixed(2)}
            </span>
          </div>

          <button
            type="button"
            disabled={!hasItems || isCheckoutActive}
            onClick={onContinueCheckout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#2A211B] text-[#FCF9F4] hover:bg-[#3F3128] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Continue to Checkout</span>
          </button>
        </div>
      </div>
    </header>
  );
};
