import React from 'react';
import { ChevronDown, ChevronUp, Plus, Minus, BarChart3 } from 'lucide-react';
import { INGREDIENTS, MixSelection, NutritionSummary } from '../data/ingredients';
import { CheckoutStage } from '../three/GranolaSceneManager';

interface BottomDockProps {
  selection: MixSelection;
  nutrition: NutritionSummary;
  collapsed: boolean;
  checkoutStage: CheckoutStage;
  onToggleCollapse: () => void;
  onAddIngredient: (id: string) => void;
  onRemoveIngredient: (id: string) => void;
  onOpenNutrition: () => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  selection,
  nutrition,
  collapsed,
  checkoutStage,
  onToggleCollapse,
  onAddIngredient,
  onRemoveIngredient,
  onOpenNutrition,
}) => {
  // When placed, the collapsible bottom CheckoutDrawer handles the bottom bar
  if (checkoutStage === 'placed') {
    return null;
  }

  if (checkoutStage !== 'idle') {
    const statusText =
      checkoutStage === 'mixing'
        ? 'Stirring your fresh ingredients with the wooden spoon...'
        : checkoutStage === 'entering'
        ? 'Preparing your custom hola Granola pouch...'
        : checkoutStage === 'pouring'
        ? 'Pouring your fresh granola blend into the bag...'
        : 'Sealing the pouch to lock in crunch...';

    return (
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 px-5 py-2.5 bg-[#FCF9F4]/[0.94] border border-[#DFD3C1] rounded-xl shadow-md text-xs sm:text-sm font-medium text-[#221C18] whitespace-nowrap">
        {statusText}
      </div>
    );
  }

  return (
    <div className="fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 w-[94vw] max-w-[920px] flex flex-col items-center pointer-events-none">
      {/* Collapse/Expand Handle + Mobile Quick Actions */}
      <div className="flex items-center gap-2 mb-1.5 pointer-events-auto">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FCF9F4]/[0.94] border border-[#DFD3C1] text-[11px] font-medium text-[#4A3C31] hover:text-[#221C18] shadow-sm cursor-pointer transition-colors whitespace-nowrap"
        >
          {collapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Show Ingredients ({nutrition.totalServings})</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenNutrition}
          className="md:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FCF9F4]/[0.94] border border-[#DFD3C1] text-[11px] font-medium text-[#4A3C31] shadow-sm cursor-pointer whitespace-nowrap"
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span className="font-mono-num">{nutrition.totalCalories} kcal</span>
        </button>
      </div>

      {/* Collapsible Minimalist Ingredient Dock */}
      {!collapsed && (
        <div className="w-full bg-[#FCF9F4]/[0.94] border border-[#DFD3C1] rounded-2xl px-3 sm:px-4 py-2.5 shadow-lg pointer-events-auto">
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#EAE0D0] text-[11px] text-[#6B5A48]">
            <span className="truncate">
              Look around or tilt phone · Click dish to drop · Click bowl to inspect · Click coffee mug to sip
            </span>
            <span className="font-mono-num font-medium text-[#221C18] shrink-0">
              {nutrition.totalWeightGrams}g · {nutrition.totalProtein}g protein
            </span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto thin-scroll pb-0.5">
            {INGREDIENTS.map((item) => {
              const count = selection[item.id] || 0;
              const remaining = Math.max(0, item.maxServings - count);
              const atMax = remaining === 0;
              return (
                <div
                  key={item.id}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-colors shrink-0 ${
                    atMax
                      ? 'bg-[#EFE7DA] border-[#D3C3AE] opacity-80'
                      : count > 0
                      ? 'bg-[#F5ECE0] border-[#C67D3B]/60'
                      : 'bg-white/80 border-[#E5DAC8] hover:border-[#C67D3B]/45'
                  }`}
                >
                  <button
                    type="button"
                    disabled={atMax}
                    onClick={() => onAddIngredient(item.id)}
                    className="flex items-center gap-2 text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    title={
                      atMax
                        ? `${item.name} bowl is empty (max ${item.maxServings} scoops)`
                        : `Add ${item.name} (${remaining} left)`
                    }
                  >
                    <span
                      className="w-3 h-3 rounded-sm shrink-0 border border-black/10"
                      style={{ backgroundColor: item.primaryColor }}
                    />
                    <span className="text-xs font-medium text-[#221C18] whitespace-nowrap">
                      {item.shortName}
                    </span>
                  </button>

                  {count > 0 ? (
                    <div className="flex items-center gap-1 ml-0.5 pl-1.5 border-l border-[#DECDB7]">
                      <button
                        type="button"
                        onClick={() => onRemoveIngredient(item.id)}
                        aria-label={`Remove one ${item.name}`}
                        className="w-5 h-5 rounded-md flex items-center justify-center text-[#5A4A3C] hover:bg-[#E7D8C3] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-mono-num text-[11px] font-semibold text-[#221C18] min-w-[26px] text-center">
                        {count}/{item.maxServings}
                      </span>
                      <button
                        type="button"
                        disabled={atMax}
                        onClick={() => onAddIngredient(item.id)}
                        aria-label={`Add one ${item.name}`}
                        className="w-5 h-5 rounded-md flex items-center justify-center text-[#5A4A3C] hover:bg-[#E7D8C3] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAddIngredient(item.id)}
                      aria-label={`Add ${item.name}`}
                      className="w-5 h-5 rounded-md flex items-center justify-center text-[#8B7560] hover:text-[#221C18] hover:bg-[#EFE5D7] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
