# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is an AI-powered time management app with a retro terminal aesthetic. We're using a sprint-based development approach with comprehensive progress tracking. The project follows a modular monolith architecture that can scale to microservices.

**Current Status**: Active development - Sprint 01 in progress  
**Theme**: Retro terminal aesthetic with green color palette  
**Timeline**: 12 weeks (accelerated with Claude Code assistance)  
**Approach**: AI-first from the beginning

## Key Documents

- `master_prd_ai_first_super_app_v_2.md` - Main PRD for the complete application architecture
- `meals_workouts_suggestion_engine_with_nutrition_api_integration.md` - Detailed specifications for the nutrition and workout features

## Architecture Overview

The planned application follows a multi-agent architecture with several specialized components:

### Core Agents
- **Planner Agent**: Converts goals into milestones and elastic time blocks
- **Health Agent**: Manages periodization, workout adaptation, and meal timing
- **Meal Agent**: Generates nutrition-optimized meal plans with macro/micro tracking
- **Context Agent**: Monitors environmental signals and proposes minimal schedule adjustments
- **Comms Agent** (optional): Handles calendar invitations and auto-blocking

### Key Technical Components
- **Constraint Solver**: OR-Tools based validation for all schedule changes
- **Success Odds Model**: Bayesian model for predicting task completion likelihood
- **Nutrition Resolver API**: Authoritative macro/micro data integration
- **Google Calendar Integration**: Bidirectional sync with primary (read) and coach planner (write)
- **Explainable Reflow Engine**: Immediate mode schedule adjustments with guardrails

### Data Architecture
The system uses structured entities including:
- Users, Goals, Keystones, Blocks with outcome tokens and elastic durations
- Meal cards, nutrition data, pantry management
- Recurrence rules and series management
- Micro-commits and make-up ledgers for goal recovery

## Development Context

This is a greenfield project with no existing codebase yet. The repository currently contains only planning documents. When implementing:

1. **Multi-Modal Design**: The app combines time blocking, nutrition planning, and workout scheduling
2. **Real-Time Constraints**: All changes must validate against strict guardrails (≤80ms solver, ≤300ms apply)
3. **User Experience**: Immediate mode with diff previews, undo capability (5s window), and explainable AI decisions
4. **Health Integration**: No wearables in v2.1, relies on manual energy tags and sleep status
5. **Card-Based UI**: Structured meal and workout cards with embedded actions and nutrition data

## Planning Philosophy

- **Outcome-driven**: Focus on completion rather than time spent
- **Elastic blocks**: Min-max duration bands for flexible scheduling
- **Recovery mechanisms**: Micro-commits (5-10min) and make-up ledgers (≤72h)
- **Minimal churn**: Throttled changes (≤1 reflow/30min) with blast radius limits (≤3 blocks or ≤45min)

When starting implementation, prioritize the constraint solver and core scheduling logic as these underpin all other features.

## 🔄 Progress Tracking & Git Workflow

### **CRITICAL**: Always Update Progress Tracking

Every task completion MUST include:
1. **Update task status** in current sprint file (🔵 → 🟡 → 🟢)
2. **Log progress** in project dashboard
3. **Create daily log entry** with accomplishments
4. **Commit to git** with descriptive messages

### **Git Commit Guidelines**

#### **Commit Message Format**
```
[SPRINT-##] [TASK] Brief description

- Specific changes made
- Any notable implementations
- Links to files modified

Progress: Updated sprint tracking
```

#### **Examples**
```
[SPRINT-01] [T1.1] Set up development environment

- Installed Node.js v20, PostgreSQL 15, Redis
- Configured VS Code with required extensions
- Validated all installations working
- Created local database instance

Progress: T1.1 completed in sprint-01-foundation.md
```

```
[SPRINT-01] [T1.2] Initialize Next.js project with terminal theme

- Created Next.js 14 project with TypeScript
- Implemented custom green terminal color palette
- Added JetBrains Mono font
- Configured Tailwind with custom theme
- Set up project structure

Progress: T1.2 completed, updated dashboard
Files: src/app/globals.css, tailwind.config.js, package.json
```

### **Daily Workflow**

#### **Morning (Start of coding session)**
1. Review current sprint plan: `progress-tracking/sprints/sprint-##.md`
2. Check project dashboard: `progress-tracking/project-dashboard.md` 
3. Create today's daily log: `progress-tracking/daily-logs/YYYY-MM-DD.md`
4. Set 6-hour work session goals

#### **During Development**
1. Update task status in sprint file when starting task (🔵 → 🟡)
2. Make frequent commits with clear messages
3. Update progress tracking in real-time
4. Document any blockers or discoveries

#### **End of Session**
1. Complete daily log with accomplishments
2. Update sprint progress percentages
3. Update project dashboard status
4. Commit all progress tracking updates
5. Plan next session goals

### **File Updates Required for Each Task**

#### **Always Update**
- `progress-tracking/sprints/sprint-##.md` - Task status changes
- `progress-tracking/project-dashboard.md` - Overall progress
- `progress-tracking/daily-logs/YYYY-MM-DD.md` - Daily accomplishments

#### **Phase/Sprint Transitions**
- `progress-tracking/phases/phase-##.md` - Phase completion status
- `progress-tracking/milestones/milestone-##.md` - Milestone achievement
- `README.md` - Update project status if significant milestone

### **Quality Gates**

#### **Before Marking Task Complete** (🟡 → 🟢)
1. **Functionality**: Feature works as specified
2. **Tests**: Relevant tests written and passing
3. **Documentation**: Code commented, README updated if needed
4. **Performance**: Meets performance targets
5. **Progress Tracking**: All tracking files updated
6. **Git**: Changes committed with proper message

#### **Before Sprint Completion**
1. **Sprint Review**: All tasks completed or properly deferred
2. **Demo Prep**: Working features demonstrated
3. **Retrospective**: Learning and improvements documented
4. **Next Sprint**: Planning updated for next sprint

### **Progress Tracking Commands**

#### **Quick Status Check**
```bash
# View current sprint progress
cat progress-tracking/sprints/sprint-01-foundation.md | grep "🟢\|🟡\|🔵"

# View dashboard
cat progress-tracking/project-dashboard.md | head -20
```

#### **Update Dashboard Script** (Future automation)
```bash
# TODO: Create script to auto-update dashboard from sprint files
./scripts/update-dashboard.sh
```

## 🎨 Design System (Terminal Theme)

### **Color Palette** (Approved)
```css
:root {
  --black: #020202;
  --black-600: #353535;
  --dark-green: #0d2818;
  --pakistan-green: #04471c;
  --sea-green: #058c42;
  --malachite: #16db65;
}
```

### **Typography**
- **Primary Font**: JetBrains Mono
- **Fallback**: Fira Code, Monaco, 'Courier New'
- **Usage**: All text should use monospace for terminal aesthetic

### **Component Standards**
- **High contrast**: Green text on black backgrounds
- **Borders**: Use terminal-style ASCII characters where appropriate
- **Animations**: Minimal, typing-effect style
- **Spacing**: Consistent with terminal line heights

## 🛠️ Development Standards

### **Code Quality**
- **TypeScript**: Strict mode, no `any` types
- **Testing**: >70% coverage for core functionality
- **Performance**: <1s page load, <300ms API responses
- **Accessibility**: Keyboard navigation, screen reader friendly

### **File Organization**
```
src/
├── app/                 # Next.js app router
├── components/          # Shared UI components
├── modules/            # Feature modules (modular monolith)
├── lib/                # Shared utilities
├── stores/             # Zustand state management
└── types/              # TypeScript definitions
```

### **API Standards**
- **tRPC**: Type-safe API layer
- **Zod**: Input validation schemas
- **Error Handling**: Consistent error responses
- **Rate Limiting**: Implement for external APIs

### **Testing Strategy**
- **Unit Tests**: Jest + Testing Library
- **Integration Tests**: API route testing
- **E2E Tests**: Playwright for critical paths
- **AI Testing**: Custom validation for AI responses

## 📚 Key Resources

### **Technical Documentation**
- [Next.js 14 Docs](https://nextjs.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Prisma ORM](https://www.prisma.io/docs)
- [tRPC](https://trpc.io/docs)

### **AI Integration**
- [OpenAI API](https://platform.openai.com/docs)
- [Function Calling](https://platform.openai.com/docs/guides/function-calling)

### **Project Resources**
- **Sprint Plans**: `progress-tracking/sprints/`
- **Phase Plans**: `progress-tracking/phases/`
- **Technical Specs**: `docs/technical-architecture.md`
- **Task Breakdown**: `docs/detailed-task-breakdown.md`

## 🎯 Success Metrics

### **Sprint Success**
- 90%+ planned tasks completed
- All quality gates passed
- Progress tracking up to date
- Clean git history with descriptive commits

### **Code Quality**
- TypeScript strict mode clean
- Test coverage >70%
- Performance targets met
- Documentation current

### **Project Health**
- Sprint velocity consistent
- Blockers resolved quickly
- Learning documented
- User experience validated

---

**Remember**: Every change should move us closer to a beautiful, AI-powered time management app with a retro terminal aesthetic that users love to use daily. Track everything, commit often, and maintain high quality standards.