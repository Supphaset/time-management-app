# AI/ML Implementation Details

## Overview
Fully AI-powered system using OpenAI GPT-4 for intelligent decision-making, with specialized agents for planning, health, nutrition, and context awareness.

## Core AI Architecture

### 1. Multi-Agent System

Each agent is a specialized GPT-4 instance with custom system prompts and function calling capabilities.

```typescript
// Agent Interface
interface Agent {
  id: string;
  type: 'planner' | 'health' | 'meal' | 'context' | 'comms';
  systemPrompt: string;
  tools: Tool[];
  temperature: number;
  maxTokens: number;
}
```

#### Planner Agent
**Purpose**: Convert goals into actionable time blocks with optimal scheduling

**System Prompt Template**:
```
You are an expert time management AI that creates optimal schedules.
User context: [energy level, current time, workload]
User goals: [active goals with quotas]
Constraints: [hard blocks, buffers, occupancy cap]

Your task:
1. Analyze the user's energy patterns and optimal work times
2. Place high-priority tasks in peak productivity windows
3. Ensure elastic blocks can adapt to overruns
4. Never violate hard constraints
5. Maintain minimum 5-minute buffers between blocks

Output format: Structured JSON with block proposals
```

**Tools Available**:
- `analyzeCalendarDensity()` - Check meeting load
- `getSuccessOdds()` - Predict completion likelihood
- `proposeBlocks()` - Generate time block suggestions
- `validateConstraints()` - Check solver compliance

#### Health Agent
**Purpose**: Manage workout periodization, recovery, and meal timing

**System Prompt Template**:
```
You are a health optimization AI specializing in workout planning and recovery.
User state: [energy tag, sleep quality, last workouts]
Current phase: [periodization week]
Constraints: [available time, equipment]

Rules:
- Short sleep → Replace strength with 20-30min mobility
- Ensure post-workout protein window (≤60min)
- No heavy meals ≤60min before strength training
- Progressive overload tracking

Output: Workout selection and timing recommendations
```

**Tools Available**:
- `selectWorkout()` - Choose appropriate workout
- `adjustIntensity()` - Modify based on recovery
- `scheduleMealWindows()` - Optimal nutrition timing
- `trackProgression()` - Volume/intensity tracking

#### Meal Agent
**Purpose**: Generate nutrition-optimized meal plans with macro/micro targets

**System Prompt Template**:
```
You are a nutrition AI that creates personalized meal plans.
Daily targets: [calories, protein, carbs, fat, fiber]
Micronutrient focus: [iron, calcium, omega-3, folate]
Pantry: [available ingredients]
Preferences: [cuisine, prep time, restrictions]

Generate 2-3 meal options that:
1. Hit macro targets within ±5%
2. Maximize micronutrient coverage
3. Use pantry items when possible
4. Fit preparation time windows
5. Provide variety across the week

Output: Structured meal cards with exact ingredients/portions
```

**Tools Available**:
- `searchRecipes()` - Find matching recipes
- `calculateNutrition()` - Get macro/micro data
- `optimizePortions()` - Adjust to hit targets
- `checkPantry()` - Ingredient availability
- `suggestSubstitutions()` - Alternative ingredients

#### Context Agent
**Purpose**: Monitor environment and trigger intelligent reflows

**System Prompt Template**:
```
You are a context-aware AI that adapts schedules to real-time changes.
Current situation: [running late, energy drop, new meeting]
Active plan: [current blocks and commitments]
Constraints: [throttle limits, blast radius]

Determine minimal necessary changes:
1. Preserve keystone blocks
2. Shrink elastic blocks within bands
3. Convert optional to micro-commits if needed
4. Maintain stability score ≥70

Output: Minimal diff proposal with reasoning
```

**Tools Available**:
- `detectContextChange()` - Identify triggers
- `calculateMinimalDiff()` - Smallest valid change
- `predictImpact()` - Estimate disruption
- `suggestRecovery()` - Micro-commit + ledger

### 2. Success Odds Model

Lightweight ML model that learns from your specific behavior patterns.

```python
class SuccessOddsModel:
    """
    Contextual bandit approach with Thompson sampling
    Learns optimal time-task combinations
    """
    
    def __init__(self):
        self.features = [
            'hour_of_day',
            'day_of_week',
            'energy_level',
            'calendar_density',
            'task_type',
            'duration_minutes',
            'goal_importance',
            'consecutive_work_minutes',
            'last_break_minutes_ago'
        ]
        
        # Beta distributions for Thompson sampling
        self.alpha = defaultdict(lambda: 1)  # successes
        self.beta = defaultdict(lambda: 1)   # failures
        
    def predict(self, context: dict) -> float:
        """
        Predict success probability for given context
        Returns: probability 0-1
        """
        context_key = self._encode_context(context)
        
        # Thompson sampling for exploration/exploitation
        sampled_prob = np.random.beta(
            self.alpha[context_key],
            self.beta[context_key]
        )
        
        # Blend with time-of-day prior
        circadian_prior = self._circadian_prior(context['hour_of_day'])
        
        # Weighted average
        return 0.7 * sampled_prob + 0.3 * circadian_prior
        
    def update(self, context: dict, success: bool):
        """Update model with observed outcome"""
        context_key = self._encode_context(context)
        
        if success:
            self.alpha[context_key] += 1
        else:
            self.beta[context_key] += 1
            
    def explain(self, context: dict) -> list:
        """Return top factors affecting prediction"""
        factors = []
        
        # Energy level impact
        if context['energy_level'] == 'low':
            factors.append(('energy', -0.3, 'Low energy reduces success by 30%'))
        elif context['energy_level'] == 'peak':
            factors.append(('energy', 0.2, 'Peak energy increases success by 20%'))
            
        # Time of day impact
        hour = context['hour_of_day']
        if 9 <= hour <= 11 or 14 <= hour <= 16:
            factors.append(('time', 0.15, 'Optimal work hours'))
        elif hour < 7 or hour > 21:
            factors.append(('time', -0.25, 'Sub-optimal hours for focus'))
            
        # Calendar density
        if context['calendar_density'] > 0.5:
            factors.append(('meetings', -0.2, 'High meeting density'))
            
        return sorted(factors, key=lambda x: abs(x[1]), reverse=True)[:3]
```

### 3. OpenAI Integration Layer

```typescript
class OpenAIAgentOrchestrator {
  private client: OpenAI;
  private agents: Map<string, Agent>;
  
  constructor() {
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    
    this.initializeAgents();
  }
  
  async runAgent(
    agentType: string, 
    context: AgentContext,
    tools: Tool[]
  ): Promise<AgentResponse> {
    const agent = this.agents.get(agentType);
    
    const response = await this.client.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        {
          role: "system",
          content: agent.systemPrompt
        },
        {
          role: "user",
          content: JSON.stringify(context)
        }
      ],
      tools: tools.map(t => ({
        type: "function",
        function: t.schema
      })),
      tool_choice: "auto",
      temperature: agent.temperature,
      max_tokens: agent.maxTokens,
      response_format: { type: "json_object" }
    });
    
    // Process tool calls if any
    if (response.choices[0].message.tool_calls) {
      return this.processToo
lCalls(
        response.choices[0].message.tool_calls,
        context
      );
    }
    
    return JSON.parse(response.choices[0].message.content);
  }
  
  async orchestrate(trigger: OrchestratorTrigger): Promise<Plan> {
    // 1. Context Agent assesses situation
    const contextAnalysis = await this.runAgent('context', {
      trigger,
      currentPlan: this.getCurrentPlan(),
      signals: this.getSignals()
    });
    
    // 2. Planner Agent generates proposals
    const planProposals = await this.runAgent('planner', {
      context: contextAnalysis,
      goals: this.getActiveGoals(),
      constraints: this.getConstraints()
    });
    
    // 3. Health Agent adjusts for wellness
    const healthAdjustments = await this.runAgent('health', {
      proposals: planProposals,
      userState: this.getUserHealthState()
    });
    
    // 4. Meal Agent optimizes nutrition
    const mealPlan = await this.runAgent('meal', {
      schedule: healthAdjustments.schedule,
      nutritionTargets: this.getNutritionTargets(),
      pantry: this.getPantryItems()
    });
    
    // 5. Validate with constraint solver
    const validatedPlan = await this.validateWithSolver({
      ...healthAdjustments,
      meals: mealPlan
    });
    
    return validatedPlan;
  }
}
```

### 4. Constraint Solver Integration

```python
# Python service using OR-Tools
from ortools.sat.python import cp_model

class ScheduleConstraintSolver:
    def __init__(self):
        self.model = cp_model.CpModel()
        self.solver = cp_model.CpSolver()
        
    def validate_schedule(self, blocks: List[Block], constraints: Constraints):
        """
        Validate schedule meets all constraints
        Returns: (valid: bool, violations: List[str])
        """
        
        # Decision variables
        start_times = {}
        end_times = {}
        
        for block in blocks:
            start_times[block.id] = self.model.NewIntVar(
                block.earliest_start,
                block.latest_start,
                f'start_{block.id}'
            )
            end_times[block.id] = self.model.NewIntVar(
                block.earliest_end,
                block.latest_end,
                f'end_{block.id}'
            )
            
            # Duration constraints (elastic)
            duration = end_times[block.id] - start_times[block.id]
            self.model.Add(duration >= block.duration_min)
            self.model.Add(duration <= block.duration_max)
        
        # Buffer constraints
        for i, block1 in enumerate(blocks[:-1]):
            block2 = blocks[i + 1]
            self.model.Add(
                start_times[block2.id] >= end_times[block1.id] + 5
            )
        
        # Hard block constraints (immovable)
        for block in blocks:
            if block.firmness == 'hard':
                self.model.Add(start_times[block.id] == block.original_start)
                self.model.Add(end_times[block.id] == block.original_end)
        
        # Keystone constraints (±15 min)
        for block in blocks:
            if block.is_keystone:
                self.model.Add(
                    start_times[block.id] >= block.anchor_time - 15
                )
                self.model.Add(
                    start_times[block.id] <= block.anchor_time + 15
                )
        
        # Occupancy cap
        total_minutes = sum([
            end_times[b.id] - start_times[b.id] 
            for b in blocks if not b.is_sleep
        ])
        self.model.Add(total_minutes <= constraints.max_occupied_minutes)
        
        # Solve
        self.solver.parameters.max_time_in_seconds = 0.08  # 80ms limit
        status = self.solver.Solve(self.model)
        
        if status == cp_model.OPTIMAL or status == cp_model.FEASIBLE:
            return True, []
        else:
            return False, self.get_violations()
    
    def optimize_schedule(self, blocks: List[Block], objective: str):
        """
        Optimize schedule for specific objective
        Options: 'minimize_movement', 'maximize_success_odds', 'balance_goals'
        """
        # Similar setup as validate...
        
        if objective == 'maximize_success_odds':
            # Maximize sum of success odds
            objective_var = sum([
                start_times[b.id] * b.success_odds_by_hour[hour]
                for b in blocks
            ])
            self.model.Maximize(objective_var)
        
        # Solve and return optimized schedule
        status = self.solver.Solve(self.model)
        return self.extract_solution(status)
```

### 5. Real-time Learning Pipeline

```typescript
// Continuous learning from user behavior
class LearningPipeline {
  async processUserAction(action: UserAction) {
    // 1. Log the action
    await this.logAction(action);
    
    // 2. Update Success Odds Model
    if (action.type === 'complete' || action.type === 'skip') {
      await this.updateSuccessOdds({
        context: action.context,
        success: action.type === 'complete'
      });
    }
    
    // 3. Learn patterns for rules
    if (action.type === 'manual_reschedule') {
      await this.detectPattern(action);
    }
    
    // 4. Adjust agent prompts based on feedback
    if (action.type === 'undo') {
      await this.adjustAgentBehavior(action.undoReason);
    }
  }
  
  async detectPattern(action: UserAction) {
    // Use GPT-4 to detect patterns
    const pattern = await this.openai.chat.completions.create({
      model: "gpt-4",
      messages: [{
        role: "system",
        content: "Detect scheduling patterns from user actions"
      }, {
        role: "user",
        content: JSON.stringify({
          recent_actions: this.getRecentActions(),
          current_action: action
        })
      }],
      response_format: { type: "json_object" }
    });
    
    if (pattern.confidence > 0.8) {
      await this.suggestRule(pattern);
    }
  }
}
```

## Performance Optimization

### Caching Strategy
- Cache OpenAI responses for 2 minutes (reflow throttle window)
- Pre-compute success odds for common contexts
- Store nutrition API results by canonical food ID

### Prompt Engineering
- Use structured outputs (JSON mode) for reliability
- Include few-shot examples in system prompts
- Implement prompt templates with variable injection

### Cost Optimization
- Use GPT-4 Turbo for complex decisions
- Batch similar requests when possible
- Implement token limits per agent type
- Cache recurring patterns

## Testing AI Components

```typescript
// AI testing framework
describe('AI Agents', () => {
  test('Planner respects hard constraints', async () => {
    const context = createTestContext({
      hardBlocks: [/* immovable meetings */],
      goals: [/* test goals */]
    });
    
    const plan = await plannerAgent.run(context);
    
    expect(plan.blocks).toRespectHardConstraints();
    expect(plan.blocks).toMaintainBuffers(5);
  });
  
  test('Health agent adapts to low energy', async () => {
    const context = createTestContext({
      energyTag: 'low',
      shortSleep: true
    });
    
    const workout = await healthAgent.selectWorkout(context);
    
    expect(workout.type).toBe('mobility');
    expect(workout.duration).toBeLessThanOrEqual(30);
  });
  
  test('Success odds model calibration', async () => {
    const predictions = [];
    const outcomes = [];
    
    // Run for 14 days of test data
    for (const day of testDays) {
      const pred = await successOddsModel.predict(day.context);
      const outcome = day.actualOutcome;
      
      predictions.push(pred);
      outcomes.push(outcome);
    }
    
    const brierScore = calculateBrier(predictions, outcomes);
    expect(brierScore).toBeLessThanOrEqual(0.20);
  });
});
```

This implementation provides a fully AI-powered system that's genuinely smart, learning from your behavior and making intelligent decisions about your schedule.