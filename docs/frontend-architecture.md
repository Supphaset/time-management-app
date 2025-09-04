# Frontend Architecture - Next.js Modular Monolith

## Overview
Modern, responsive web-first application using Next.js 14 with App Router, optimized for real-time updates and AI-powered interactions.

## Technology Stack

### Core Framework
- **Next.js 14**: App Router, Server Components, Server Actions
- **React 18**: Concurrent features, Suspense boundaries
- **TypeScript**: Strict mode for type safety
- **Tailwind CSS**: Utility-first styling with custom design tokens
- **Radix UI**: Accessible, unstyled component primitives

### State Management
- **Zustand**: Lightweight global state
- **TanStack Query**: Server state and caching
- **Jotai**: Atomic state for complex UI states

### Real-time & Communication
- **Socket.IO Client**: Real-time schedule updates
- **SWR**: Data fetching with optimistic updates
- **Server-Sent Events**: Fallback for real-time

## Project Structure

```
src/
├── app/                      # Next.js App Router
│   ├── (auth)/              # Auth group routes
│   │   ├── login/
│   │   └── register/
│   ├── (app)/               # Main app group
│   │   ├── today/           # Today view
│   │   ├── planner/         # Week/month planner
│   │   ├── goals/           # Goals management
│   │   ├── health/          # Workouts & nutrition
│   │   └── insights/        # Analytics
│   ├── api/                 # API routes
│   │   ├── trpc/           # tRPC endpoints
│   │   └── webhooks/       # External webhooks
│   ├── layout.tsx          # Root layout
│   └── global.css          # Global styles
│
├── modules/                  # Modular business logic
│   ├── schedule/
│   │   ├── components/      # Schedule-specific components
│   │   ├── hooks/          # Custom hooks
│   │   ├── services/       # API calls
│   │   ├── stores/         # Zustand stores
│   │   ├── types/          # TypeScript types
│   │   └── utils/          # Helper functions
│   ├── ai-agents/
│   ├── nutrition/
│   ├── health/
│   └── analytics/
│
├── components/              # Shared components
│   ├── ui/                 # Base UI components
│   │   ├── Button/
│   │   ├── Card/
│   │   ├── Modal/
│   │   └── ...
│   ├── cards/              # Domain cards
│   │   ├── MealCard/
│   │   ├── WorkoutCard/
│   │   └── BlockCard/
│   └── layout/             # Layout components
│       ├── Sidebar/
│       ├── Header/
│       └── MobileNav/
│
├── lib/                     # Core libraries
│   ├── api/                # API client setup
│   ├── auth/               # Auth utilities
│   ├── realtime/           # WebSocket setup
│   └── utils/              # Shared utilities
│
└── styles/                  # Styling
    ├── tokens/             # Design tokens
    └── animations/         # Framer Motion presets
```

## Component Architecture

### 1. Today View - Real-time Schedule

```tsx
// app/(app)/today/page.tsx
export default async function TodayPage() {
  // Server Component - initial data fetch
  const initialData = await getTodaySchedule();
  
  return (
    <TodayView initialData={initialData} />
  );
}

// modules/schedule/components/TodayView.tsx
'use client';

export function TodayView({ initialData }: TodayViewProps) {
  const { blocks, reflow, isRefreshing } = useSchedule(initialData);
  const { currentBlock, timeToNext } = useCurrentBlock(blocks);
  const { energy, shortSleep } = useEnergyTracking();
  
  return (
    <div className="flex flex-col gap-4">
      {/* Now Card - Current/Next Block */}
      <NowCard 
        block={currentBlock}
        onStart={() => startBlock(currentBlock.id)}
        onSlide={(minutes) => slideBlock(currentBlock.id, minutes)}
        onMicroCommit={() => createMicroCommit(currentBlock.id)}
      />
      
      {/* Energy Ribbon */}
      <EnergyRibbon 
        current={energy}
        onChange={setEnergy}
        shortSleep={shortSleep}
      />
      
      {/* Success Odds Display */}
      <SuccessOddsChips blocks={blocks} />
      
      {/* Timeline View */}
      <Timeline 
        blocks={blocks}
        onBlockClick={selectBlock}
        onDrag={handleDrag}
      />
      
      {/* Quick Actions */}
      <QuickActions>
        <MealPlanButton />
        <ReflowButton onReflow={reflow} />
      </QuickActions>
      
      {/* Diff Drawer - Shows proposed changes */}
      <DiffDrawer 
        isOpen={!!reflow.proposal}
        proposal={reflow.proposal}
        onApply={reflow.apply}
        onReject={reflow.reject}
      />
    </div>
  );
}
```

### 2. Card-Based Components

```tsx
// components/cards/MealCard/MealCard.tsx
interface MealCardProps {
  meal: Meal;
  variant: 'compact' | 'detailed' | 'editable';
  onSchedule?: (time: Date) => void;
  onCustomize?: () => void;
  onRegenerate?: () => void;
}

export function MealCard({ 
  meal, 
  variant, 
  onSchedule,
  onCustomize,
  onRegenerate 
}: MealCardProps) {
  const { showNutritionDiff, diff } = useNutritionDiff();
  
  return (
    <Card className="relative">
      {/* Header */}
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle>{meal.title}</CardTitle>
            <div className="flex gap-2 mt-1">
              {meal.badges.map(badge => (
                <Badge key={badge} variant="secondary">
                  {badge}
                </Badge>
              ))}
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold">{meal.kcal}</p>
            <p className="text-sm text-muted">kcal</p>
          </div>
        </div>
      </CardHeader>
      
      {/* Macro Display */}
      <CardContent>
        <MacroBar macros={meal.macros} />
        
        {variant === 'detailed' && (
          <>
            {/* Ingredients List */}
            <IngredientsList 
              ingredients={meal.ingredients}
              showPantryStatus
            />
            
            {/* Micronutrients */}
            <MicronutrientCoverage micros={meal.micros} />
            
            {/* Why This Section */}
            <WhyThisSection reasons={meal.whyThis} />
          </>
        )}
        
        {/* Nutrition Diff (when customizing) */}
        {showNutritionDiff && (
          <NutritionDiff before={diff.before} after={diff.after} />
        )}
      </CardContent>
      
      {/* Actions */}
      <CardFooter className="flex gap-2">
        {onSchedule && (
          <Button onClick={() => onSchedule(meal.scheduledTime)}>
            Schedule
          </Button>
        )}
        {onCustomize && (
          <Button variant="outline" onClick={onCustomize}>
            Customize
          </Button>
        )}
        {onRegenerate && (
          <Button variant="ghost" onClick={onRegenerate}>
            <RefreshIcon /> Regenerate
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
```

### 3. Real-time Updates

```tsx
// lib/realtime/socket.ts
import { io, Socket } from 'socket.io-client';

class RealtimeManager {
  private socket: Socket | null = null;
  private listeners = new Map<string, Set<Function>>();
  
  connect() {
    this.socket = io(process.env.NEXT_PUBLIC_WS_URL, {
      transports: ['websocket', 'polling'],
    });
    
    this.socket.on('schedule:update', this.handleScheduleUpdate);
    this.socket.on('reflow:proposal', this.handleReflowProposal);
    this.socket.on('block:started', this.handleBlockStarted);
  }
  
  private handleScheduleUpdate = (data: ScheduleUpdate) => {
    // Update local state via Zustand
    useScheduleStore.getState().updateSchedule(data);
    
    // Invalidate React Query cache
    queryClient.invalidateQueries(['schedule', data.date]);
  };
  
  private handleReflowProposal = (proposal: ReflowProposal) => {
    // Show diff drawer
    useReflowStore.getState().showProposal(proposal);
  };
}

// Hook for components
export function useRealtime(event: string, handler: Function) {
  useEffect(() => {
    realtimeManager.on(event, handler);
    return () => realtimeManager.off(event, handler);
  }, [event, handler]);
}
```

### 4. State Management

```tsx
// modules/schedule/stores/scheduleStore.ts
import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

interface ScheduleState {
  blocks: Block[];
  currentDay: string;
  energyLevel: EnergyLevel;
  shortSleep: boolean;
  
  // Actions
  updateBlock: (id: string, updates: Partial<Block>) => void;
  slideBlock: (id: string, minutes: number) => void;
  createMicroCommit: (blockId: string, minutes: number) => void;
  setEnergyLevel: (level: EnergyLevel) => void;
}

export const useScheduleStore = create<ScheduleState>()(
  devtools(
    persist(
      immer((set) => ({
        blocks: [],
        currentDay: new Date().toISOString().split('T')[0],
        energyLevel: 'normal',
        shortSleep: false,
        
        updateBlock: (id, updates) =>
          set((state) => {
            const block = state.blocks.find(b => b.id === id);
            if (block) {
              Object.assign(block, updates);
            }
          }),
          
        slideBlock: (id, minutes) =>
          set((state) => {
            const block = state.blocks.find(b => b.id === id);
            if (block && block.firmness !== 'hard') {
              block.startTime = addMinutes(block.startTime, minutes);
              block.endTime = addMinutes(block.endTime, minutes);
            }
          }),
          
        createMicroCommit: (blockId, minutes) =>
          set((state) => {
            const block = state.blocks.find(b => b.id === blockId);
            if (block) {
              block.microCommit = { minutes, createdAt: new Date() };
              block.status = 'micro_committed';
            }
          }),
          
        setEnergyLevel: (level) =>
          set((state) => {
            state.energyLevel = level;
          }),
      })),
      {
        name: 'schedule-storage',
        partialize: (state) => ({
          energyLevel: state.energyLevel,
          shortSleep: state.shortSleep,
        }),
      }
    )
  )
);
```

### 5. Optimistic Updates

```tsx
// modules/schedule/hooks/useOptimisticSchedule.ts
export function useOptimisticSchedule() {
  const queryClient = useQueryClient();
  
  const slideBlockMutation = useMutation({
    mutationFn: async ({ blockId, minutes }: SlideBlockParams) => {
      return api.blocks.slide(blockId, minutes);
    },
    
    onMutate: async ({ blockId, minutes }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries(['schedule']);
      
      // Snapshot previous value
      const previousSchedule = queryClient.getQueryData(['schedule']);
      
      // Optimistically update
      queryClient.setQueryData(['schedule'], (old: Schedule) => ({
        ...old,
        blocks: old.blocks.map(block =>
          block.id === blockId
            ? {
                ...block,
                startTime: addMinutes(block.startTime, minutes),
                endTime: addMinutes(block.endTime, minutes),
              }
            : block
        ),
      }));
      
      return { previousSchedule };
    },
    
    onError: (err, variables, context) => {
      // Rollback on error
      if (context?.previousSchedule) {
        queryClient.setQueryData(['schedule'], context.previousSchedule);
      }
      
      toast.error('Failed to update schedule');
    },
    
    onSuccess: () => {
      toast.success('Schedule updated');
    },
    
    onSettled: () => {
      queryClient.invalidateQueries(['schedule']);
    },
  });
  
  return { slideBlock: slideBlockMutation.mutate };
}
```

### 6. Responsive Design

```tsx
// components/layout/ResponsiveContainer.tsx
export function ResponsiveContainer({ children }: { children: ReactNode }) {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const isTablet = useMediaQuery('(max-width: 1024px)');
  
  return (
    <div className={cn(
      "mx-auto px-4",
      isMobile && "max-w-full",
      isTablet && !isMobile && "max-w-3xl",
      !isTablet && "max-w-7xl"
    )}>
      {children}
    </div>
  );
}

// Mobile-specific components
export function MobileTimelineView({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-2">
      {blocks.map((block) => (
        <SwipeableBlock
          key={block.id}
          block={block}
          onSwipeLeft={() => showActions(block.id)}
          onSwipeRight={() => startBlock(block.id)}
        >
          <CompactBlockCard block={block} />
        </SwipeableBlock>
      ))}
    </div>
  );
}
```

### 7. Performance Optimization

```tsx
// Virtualization for long lists
import { VirtualList } from '@tanstack/react-virtual';

export function VirtualizedBlockList({ blocks }: { blocks: Block[] }) {
  const parentRef = useRef<HTMLDivElement>(null);
  
  const virtualizer = useVirtualizer({
    count: blocks.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 80,
    overscan: 5,
  });
  
  return (
    <div ref={parentRef} className="h-[600px] overflow-auto">
      <div
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          position: 'relative',
        }}
      >
        {virtualizer.getVirtualItems().map((virtualItem) => (
          <div
            key={virtualItem.key}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: `${virtualItem.size}px`,
              transform: `translateY(${virtualItem.start}px)`,
            }}
          >
            <BlockCard block={blocks[virtualItem.index]} />
          </div>
        ))}
      </div>
    </div>
  );
}

// Code splitting for routes
const GoalsPage = lazy(() => import('./modules/goals/pages/GoalsPage'));
const HealthPage = lazy(() => import('./modules/health/pages/HealthPage'));

// Image optimization
import Image from 'next/image';

export function MealImage({ src, alt }: { src: string; alt: string }) {
  return (
    <Image
      src={src}
      alt={alt}
      width={400}
      height={300}
      placeholder="blur"
      blurDataURL={shimmerBlurDataUrl}
      loading="lazy"
    />
  );
}
```

### 8. Accessibility

```tsx
// Keyboard navigation
export function useKeyboardNavigation() {
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Global shortcuts
      if (e.metaKey || e.ctrlKey) {
        switch (e.key) {
          case 'k': // Command palette
            openCommandPalette();
            break;
          case 's': // Quick save/apply
            applyCurrentProposal();
            break;
          case 'z': // Undo
            undoLastAction();
            break;
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, []);
}

// Focus management
export function FocusTrap({ children, active }: FocusTrapProps) {
  const ref = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (!active) return;
    
    const element = ref.current;
    if (!element) return;
    
    const focusableElements = element.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    const firstElement = focusableElements[0] as HTMLElement;
    const lastElement = focusableElements[
      focusableElements.length - 1
    ] as HTMLElement;
    
    firstElement?.focus();
    
    const handleTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      
      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement?.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement?.focus();
        }
      }
    };
    
    element.addEventListener('keydown', handleTab);
    return () => element.removeEventListener('keydown', handleTab);
  }, [active]);
  
  return <div ref={ref}>{children}</div>;
}
```

## Design System

### Colors & Theming
```css
/* styles/tokens/colors.css */
:root {
  --color-primary: #3b82f6;
  --color-success: #10b981;
  --color-warning: #f59e0b;
  --color-error: #ef4444;
  
  --energy-low: #fbbf24;
  --energy-normal: #60a5fa;
  --energy-peak: #34d399;
  
  --block-hard: #6b7280;
  --block-soft: #3b82f6;
  --block-optional: #a78bfa;
}
```

### Animation Presets
```tsx
// styles/animations/presets.ts
export const slideIn = {
  initial: { x: -20, opacity: 0 },
  animate: { x: 0, opacity: 1 },
  exit: { x: 20, opacity: 0 },
  transition: { duration: 0.2 }
};

export const fadeScale = {
  initial: { scale: 0.95, opacity: 0 },
  animate: { scale: 1, opacity: 1 },
  exit: { scale: 0.95, opacity: 0 },
  transition: { duration: 0.15 }
};
```

This frontend architecture provides a solid foundation for a responsive, real-time, AI-powered scheduling application with excellent user experience and performance.