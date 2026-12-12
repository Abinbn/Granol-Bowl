import React from 'react';
import { X } from 'lucide-react';
import { HoveredIngredientInfo } from '../three/GranolaSceneManager';

interface HoverCardProps {
  hovered: HoveredIngredientInfo | null;
  mobileTapped: HoveredIngredientInfo | null;
  currentCount: number;
  mobileCount: number;
  onDismissMobile: () => void;
}

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

export const HoverCard: React.FC<HoverCardProps> = ({
  hovered,
  mobileTapped,
  currentCount,
  mobileCount,
  onDismissMobile,
}) => {
  // Mobile bottom info drawer when user taps an ingredient dish
  if (mobileTapped) {
    const { spec } = mobileTapped;
    const atMax = mobileCount >= spec.maxServings;
    return (
      <div
        className="fixed bottom-14 left-3 right-3 z-25 mx-auto max-w-md pointer-events-auto"
        role="status"
      >
        <div className="bg-[#FCF9F4]/[0.97] border border-[#D8CBB8] rounded-2xl px-4 py-3 shadow-xl text-[#221C18]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0 border border-black/10"
                  style={{ backgroundColor: spec.primaryColor }}
                />
                <h3 className="font-display text-sm font-semibold leading-tight text-[#221C18] truncate">
                  {spec.name}
                </h3>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#6E5C4B]">
                <span className="font-mono-num font-semibold text-[#A45D23]">
                  {spec.calories} kcal
                </span>
                <span aria-hidden="true">·</span>
                <span>{spec.servingLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{spec.protein}g protein</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onDismissMobile}
              aria-label="Close ingredient details"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#5A4A3C] hover:bg-[#EFE5D7] shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-[#46392E]">
            {spec.benefits}
          </p>

          <div className="mt-2 pt-2 border-t border-[#E8DEC8] flex items-center justify-between text-[11px]">
            <span className="font-medium text-[#2E5E3E]">
              {atMax
                ? `Added ${spec.shortName} to your bowl (dish empty)`
                : `Recently added ${spec.shortName} to your bowl`}
            </span>
            <span className="font-mono-num font-semibold text-[#221C18]">
              {mobileCount}/{spec.maxServings} in bowl
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (!hovered) return null;

  const { spec, screenX, screenY, bowlScreenX, bowlScreenY } = hovered;
  const cardW = 264;
  const cardH = 156;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

  const minTop = 78;
  const maxBottom = vh - 146;

  // Protected exclusion zones so popup NEVER covers the hovered ingredient dish OR the main bowl
  const dishZone: Rect = {
    left: screenX - 78,
    right: screenX + 78,
    top: screenY - 76,
    bottom: screenY + 76,
  };
  const bowlZone: Rect = {
    left: bowlScreenX - 130,
    right: bowlScreenX + 130,
    top: bowlScreenY - 96,
    bottom: bowlScreenY + 96,
  };

  const dx = screenX - bowlScreenX;
  const isLeftSide = dx <= 0;

  const candidates: Array<{ left: number; top: number }> = [
    isLeftSide
      ? { left: screenX - cardW - 84, top: screenY - cardH / 2 }
      : { left: screenX + 84, top: screenY - cardH / 2 },
    isLeftSide
      ? { left: screenX + 84, top: screenY - cardH / 2 }
      : { left: screenX - cardW - 84, top: screenY - cardH / 2 },
    { left: screenX - cardW / 2, top: screenY - cardH - 84 },
    { left: isLeftSide ? 20 : vw - cardW - 20, top: 82 },
    { left: isLeftSide ? vw - cardW - 20 : 20, top: 82 },
  ];

  let chosen = { left: 20, top: 82 };

  for (const cand of candidates) {
    const clampedLeft = Math.min(Math.max(cand.left, 16), vw - cardW - 16);
    const clampedTop = Math.min(Math.max(cand.top, minTop), Math.max(minTop, maxBottom - cardH));
    const rect: Rect = {
      left: clampedLeft,
      top: clampedTop,
      right: clampedLeft + cardW,
      bottom: clampedTop + cardH,
    };

    if (!rectsOverlap(rect, dishZone) && !rectsOverlap(rect, bowlZone)) {
      chosen = { left: clampedLeft, top: clampedTop };
      break;
    }
  }

  return (
    <div
      className="fixed z-20 pointer-events-none transition-all duration-150 ease-out"
      style={{
        left: `${chosen.left}px`,
        top: `${chosen.top}px`,
        width: `${cardW}px`,
      }}
    >
      <div className="bg-[#FCF9F4]/[0.96] border border-[#D8CBB8] rounded-xl px-4 py-3 shadow-lg text-[#221C18]">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-[15px] font-semibold leading-tight text-[#221C18]">
            {spec.name}
          </h3>
          <span className="font-mono-num text-xs font-semibold text-[#A45D23] shrink-0">
            {spec.calories} kcal
          </span>
        </div>

        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#6E5C4B]">
          <span>{spec.servingLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">{spec.protein}g protein</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">${spec.price.toFixed(2)}</span>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[#46392E]">
          {spec.benefits}
        </p>

        <div className="mt-2 pt-2 border-t border-[#E8DEC8] flex items-center justify-between text-[11px] text-[#7D6854]">
          <span>
            {currentCount >= spec.maxServings
              ? 'Dish empty (max added)'
              : 'Click dish to drop in bowl'}
          </span>
          {currentCount > 0 && (
            <span className="font-mono-num font-medium text-[#221C18]">
              In bowl: {currentCount}/{spec.maxServings}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
