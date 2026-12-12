import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HelpCircle, Compass, Check } from 'lucide-react';
import {
  calculateNutrition,
  INGREDIENTS,
  MixSelection,
} from './data/ingredients';
import { soundEffects } from './audio/soundEffects';
import {
  CheckoutStage,
  GranolaSceneManager,
  HoveredIngredientInfo,
} from './three/GranolaSceneManager';
import { TopBar } from './components/TopBar';
import { HoverCard } from './components/HoverCard';
import { BottomDock } from './components/BottomDock';
import { CheckoutDrawer } from './components/CheckoutDrawer';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<GranolaSceneManager | null>(null);
  const inlineInputRef = useRef<HTMLInputElement | null>(null);

  const [selection, setSelection] = useState<MixSelection>({});
  const [hovered, setHovered] = useState<HoveredIngredientInfo | null>(null);
  const [mobileTapped, setMobileTapped] = useState<HoveredIngredientInfo | null>(null);
  const [bowlInspecting, setBowlInspecting] = useState(false);
  const [inspectHelpOpen, setInspectHelpOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [checkoutStage, setCheckoutStage] = useState<CheckoutStage>('idle');
  const [drawerMode, setDrawerMode] = useState<'nutrition' | 'checkout' | null>(null);
  const [checkoutCollapsed, setCheckoutCollapsed] = useState(false);
  const [inlineNameOpen, setInlineNameOpen] = useState(false);
  const [needsGyroButton, setNeedsGyroButton] = useState(false);
  // Bottom "Show Ingredients" hidden/collapsed by default
  const [dockCollapsed, setDockCollapsed] = useState(true);
  const [muted, setMuted] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const selectionRef = useRef<MixSelection>(selection);
  selectionRef.current = selection;

  const nutrition = useMemo(() => calculateNutrition(selection), [selection]);

  const addIngredient = useCallback((id: string) => {
    const spec = INGREDIENTS.find((item) => item.id === id);
    if (!spec) return;

    const current = selectionRef.current[id] || 0;
    if (current >= spec.maxServings) return;

    const next: MixSelection = {
      ...selectionRef.current,
      [id]: current + 1,
    };
    selectionRef.current = next;
    setSelection(next);

    if (managerRef.current) {
      managerRef.current.dropIngredient(id);
      managerRef.current.syncMixSelection(next);
    }
  }, []);

  const removeIngredient = useCallback((id: string) => {
    const current = selectionRef.current[id] || 0;
    if (current <= 0) return;

    const next = { ...selectionRef.current };
    if (current === 1) {
      delete next[id];
    } else {
      next[id] = current - 1;
    }
    selectionRef.current = next;
    setSelection(next);
    managerRef.current?.syncMixSelection(next);
  }, []);

  const handleReset = useCallback(() => {
    const empty: MixSelection = {};
    selectionRef.current = empty;
    setSelection(empty);
    setDrawerMode(null);
    setMobileTapped(null);
    setInspectHelpOpen(false);
    managerRef.current?.setBowlInspecting(false);
    managerRef.current?.syncMixSelection(empty);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEffects.muted = next;
      return next;
    });
  }, []);

  const handleContinueCheckout = useCallback(() => {
    if (nutrition.totalServings <= 0) return;
    setDrawerMode(null);
    setHovered(null);
    setMobileTapped(null);
    setInspectHelpOpen(false);
    setCheckoutCollapsed(false);
    setInlineNameOpen(false);

    const nutritionLine = `${nutrition.totalCalories} kcal · ${nutrition.totalProtein}g protein · ${nutrition.totalFiber}g fiber`;

    managerRef.current?.startCheckoutSequence({
      netWeightGrams: nutrition.totalWeightGrams,
      customerName,
      nutritionLine,
    });
  }, [
    customerName,
    nutrition.totalCalories,
    nutrition.totalFiber,
    nutrition.totalProtein,
    nutrition.totalServings,
    nutrition.totalWeightGrams,
  ]);

  const handleLiveNameChange = useCallback((nextCustomerName: string) => {
    setCustomerName(nextCustomerName);
    managerRef.current?.updateBagLiveLabels(nextCustomerName);
  }, []);

  const handleFocusNameInput = useCallback(() => {
    managerRef.current?.setBagFocusClose(true);
  }, []);

  const handleBlurNameInput = useCallback(() => {
    if (!inlineNameOpen) {
      managerRef.current?.setBagFocusClose(false);
    }
  }, [inlineNameOpen]);

  const handleDoneInlineName = useCallback(() => {
    setInlineNameOpen(false);
    managerRef.current?.setBagFocusClose(false);
  }, []);

  const handleEditMixFromCheckout = useCallback(() => {
    setDrawerMode(null);
    setCheckoutCollapsed(false);
    setInlineNameOpen(false);
    managerRef.current?.returnToMixing();
  }, []);

  const handleOrderComplete = useCallback(() => {
    setDrawerMode(null);
    setCheckoutCollapsed(false);
    setInlineNameOpen(false);
    const empty: MixSelection = {};
    selectionRef.current = empty;
    setSelection(empty);
    managerRef.current?.returnToMixing();
    managerRef.current?.syncMixSelection(empty);
  }, []);

  const handleEnableGyro = useCallback(async () => {
    const granted = await managerRef.current?.enableGyro();
    if (granted) {
      setNeedsGyroButton(false);
    }
  }, []);

  useEffect(() => {
    if (inlineNameOpen) {
      const id = window.setTimeout(() => inlineInputRef.current?.focus(), 60);
      return () => clearTimeout(id);
    }
  }, [inlineNameOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (inlineNameOpen) {
          setInlineNameOpen(false);
          managerRef.current?.setBagFocusClose(false);
        } else if (bowlInspecting) {
          managerRef.current?.setBowlInspecting(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bowlInspecting, inlineNameOpen]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const manager = new GranolaSceneManager(mount);
    managerRef.current = manager;
    setNeedsGyroButton(manager.needsGyroPermission());

    manager.onHoverChange = (info) => setHovered(info);
    manager.onMobileIngredientTap = (info) => setMobileTapped(info);
    manager.onIngredientClick = (id) => addIngredient(id);
    manager.onBowlInspectChange = (inspecting) => {
      setBowlInspecting(inspecting);
      if (!inspecting) setInspectHelpOpen(false);
    };
    manager.onBagNameClick = () => {
      // Collapse checkout drawer cleanly so user has clear unobstructed close-up of the handwritten carton!
      setCheckoutCollapsed(true);
      setInlineNameOpen(true);
      manager.setBagFocusClose(true);
    };
    manager.onContextLostChange = (lost) => setContextLost(lost);
    manager.onCheckoutStageChange = (stage) => {
      setCheckoutStage(stage);
      if (stage === 'placed') {
        setDrawerMode('checkout');
        setCheckoutCollapsed(false);
      }
    };

    return () => {
      manager.dispose();
      managerRef.current = null;
    };
  }, [addIngredient]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#EFE3D0] select-none">
      {/* Stable dedicated WebGL container */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 w-full h-full"
        aria-label="Interactive 3D hola Granola kitchen studio"
      />

      {/* Graceful fallback if WebGL context is lost */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#F6F1EA] p-6 text-center">
          <div className="max-w-sm space-y-2">
            <h2 className="font-display text-xl font-semibold text-[#221C18]">
              Restoring 3D Kitchen Studio
            </h2>
            <p className="text-xs text-[#6E5C4B]">
              Graphics context paused briefly. Reload or wait a moment for the sunlit table to resume.
            </p>
          </div>
        </div>
      )}

      {/* Minimalist Top Bar */}
      <TopBar
        checkoutStage={checkoutStage}
        nutrition={nutrition}
        muted={muted}
        onReset={handleReset}
        onToggleMute={handleToggleMute}
        onOpenNutrition={() =>
          setDrawerMode((prev) => (prev === 'nutrition' ? null : 'nutrition'))
        }
        onContinueCheckout={handleContinueCheckout}
      />

      {/* Optional iOS Gyroscope Tilt Permission Button below header on mobile */}
      {needsGyroButton && checkoutStage === 'idle' && (
        <button
          type="button"
          onClick={handleEnableGyro}
          className="fixed top-[68px] sm:top-[78px] left-4 sm:left-6 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FCF9F4]/[0.94] border border-[#D8CBB8] text-[11px] font-medium text-[#3F3128] shadow-sm cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5 text-[#A45D23]" />
          <span>Enable Tilt View</span>
        </button>
      )}

      {/* Top-right (?) Question Mark Help Button below header ONLY when inspecting the bowl */}
      {checkoutStage === 'idle' && bowlInspecting && (
        <div className="fixed top-[68px] sm:top-[78px] right-4 sm:right-6 z-30 flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={() => setInspectHelpOpen((open) => !open)}
            aria-label="Bowl inspection help"
            className="w-9 h-9 rounded-full bg-[#FCF9F4]/[0.95] border border-[#D8CBB8] text-[#221C18] hover:bg-[#F3E9DB] shadow-md flex items-center justify-center cursor-pointer transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {inspectHelpOpen && (
            <div className="w-60 bg-[#FCF9F4]/[0.97] border border-[#D8CBB8] rounded-xl px-3.5 py-2.5 shadow-lg text-xs text-[#3A2D22] leading-relaxed">
              Move your pointer or tilt your phone to inspect your blend from every angle. Click
              the bowl again or press <strong className="font-mono-num">Esc</strong> to place it
              back on the table.
            </div>
          )}
        </div>
      )}

      {/* Hover Tooltip (Desktop) & Bottom Added-Ingredient Card (Mobile) */}
      {checkoutStage === 'idle' && !bowlInspecting && (
        <HoverCard
          hovered={hovered}
          mobileTapped={mobileTapped}
          currentCount={hovered ? selection[hovered.spec.id] || 0 : 0}
          mobileCount={mobileTapped ? selection[mobileTapped.spec.id] || 0 : 0}
          onDismissMobile={() => setMobileTapped(null)}
        />
      )}

      {/* Subtle First-Visit Empty Prompt (only when bowl is empty & idle) */}
      {checkoutStage === 'idle' &&
        !bowlInspecting &&
        nutrition.totalServings === 0 &&
        !hovered &&
        !mobileTapped && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-10 pointer-events-none px-4 py-1.5 rounded-xl bg-[#FCF9F4]/[0.88] border border-[#DFD3C1] text-[11px] sm:text-xs text-[#5A4A3C] whitespace-nowrap shadow-sm">
            Click any ingredient dish around the ceramic bowl to drop it in
          </div>
        )}

      {/* Compact Inline Name Input Overlay when user clicks the signature box on the back of the carton */}
      {checkoutStage === 'placed' && inlineNameOpen && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-sm bg-[#FCF9F4]/[0.97] border border-[#D8CBB8] rounded-2xl px-4 py-3 shadow-2xl space-y-2">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#5A4A3C]">
            <span>Write your name on the carton</span>
            <button
              type="button"
              onClick={handleDoneInlineName}
              className="inline-flex items-center gap-1 text-[#2E5E3E] font-semibold hover:underline cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Done</span>
            </button>
          </div>
          <input
            ref={inlineInputRef}
            type="text"
            value={customerName}
            onChange={(e) => handleLiveNameChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleDoneInlineName();
              }
            }}
            placeholder="Your name..."
            className="w-full px-3 py-1.5 rounded-xl border border-[#D8CBB8] bg-white font-handwriting text-2xl text-[#221C18] focus:outline-none focus:border-[#A45D23]"
          />
        </div>
      )}

      {/* Collapsible Bottom Control Dock (hidden by default) */}
      <BottomDock
        selection={selection}
        nutrition={nutrition}
        collapsed={dockCollapsed}
        checkoutStage={checkoutStage}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        onAddIngredient={addIngredient}
        onRemoveIngredient={removeIngredient}
        onOpenNutrition={() =>
          setDrawerMode((prev) => (prev === 'nutrition' ? null : 'nutrition'))
        }
      />

      {/* Nutrition Panel & Collapsible Bottom Checkout Drawer */}
      <CheckoutDrawer
        mode={drawerMode}
        collapsed={checkoutCollapsed}
        selection={selection}
        nutrition={nutrition}
        customerName={customerName}
        onToggleCollapse={() => setCheckoutCollapsed((c) => !c)}
        onLiveNameChange={handleLiveNameChange}
        onFocusNameInput={handleFocusNameInput}
        onBlurNameInput={handleBlurNameInput}
        onCloseNutrition={() => setDrawerMode(null)}
        onEditMix={handleEditMixFromCheckout}
        onOrderComplete={handleOrderComplete}
      />
    </div>
  );
}
