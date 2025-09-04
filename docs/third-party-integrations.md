# Third-Party Integrations

## Overview
Complete integration specifications for all external services, APIs, and tools required for the AI Time Management App.

## 1. Google Calendar Integration

### OAuth 2.0 Setup

```typescript
// Configuration
const GOOGLE_OAUTH_CONFIG = {
  clientId: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  redirectUri: `${process.env.APP_URL}/api/auth/google/callback`,
  scopes: [
    'https://www.googleapis.com/auth/calendar.readonly',      // Read primary calendar
    'https://www.googleapis.com/auth/calendar.events',        // Write to coach calendar
    'https://www.googleapis.com/auth/calendar.settings.readonly'
  ]
};
```

### Calendar Sync Service

```typescript
// lib/integrations/google-calendar.ts
import { google } from 'googleapis';

export class GoogleCalendarService {
  private oauth2Client: OAuth2Client;
  private calendar: calendar_v3.Calendar;
  
  constructor(tokens: TokenSet) {
    this.oauth2Client = new google.auth.OAuth2(
      GOOGLE_OAUTH_CONFIG.clientId,
      GOOGLE_OAUTH_CONFIG.clientSecret,
      GOOGLE_OAUTH_CONFIG.redirectUri
    );
    
    this.oauth2Client.setCredentials(tokens);
    this.calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });
  }
  
  // Bidirectional sync implementation
  async syncCalendars(userId: string) {
    try {
      // 1. Get sync token for incremental sync
      const syncToken = await this.getSyncToken(userId);
      
      // 2. Fetch changes from primary calendar
      const primaryChanges = await this.fetchPrimaryCalendarChanges(syncToken);
      
      // 3. Process changes and detect conflicts
      const conflicts = await this.detectConflicts(primaryChanges);
      
      // 4. Apply changes to our database
      await this.applyPrimaryChanges(primaryChanges, conflicts);
      
      // 5. Write our events to coach calendar
      await this.syncToCoachCalendar(userId);
      
      // 6. Update sync token
      await this.updateSyncToken(userId, primaryChanges.nextSyncToken);
      
    } catch (error) {
      if (error.code === 410) {
        // Sync token expired, do full sync
        await this.fullCalendarSync(userId);
      }
      throw error;
    }
  }
  
  // Watch for real-time updates
  async setupWatch(calendarId: string, userId: string) {
    const watchResponse = await this.calendar.events.watch({
      calendarId,
      requestBody: {
        id: `watch-${userId}-${Date.now()}`,
        type: 'web_hook',
        address: `${process.env.APP_URL}/api/webhooks/google-calendar`,
        token: await this.generateWebhookToken(userId),
        expiration: Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
      }
    });
    
    // Store watch details for renewal
    await this.storeWatchDetails(userId, watchResponse.data);
  }
  
  // Event creation with extended properties
  async createCoachEvent(block: Block) {
    const event: calendar_v3.Schema$Event = {
      summary: block.title,
      start: {
        dateTime: block.startTime.toISOString(),
        timeZone: block.timezone
      },
      end: {
        dateTime: block.endTime.toISOString(),
        timeZone: block.timezone
      },
      description: this.formatEventDescription(block),
      colorId: this.getColorForBlockType(block.type),
      
      // Extended properties for app metadata
      extendedProperties: {
        private: {
          app_block_id: block.id,
          plan_version: block.planVersion.toString(),
          firmness: block.firmness,
          goal_id: block.goalId,
          outcome_type: block.outcomeToken?.type,
          outcome_target: block.outcomeToken?.target,
          success_odds: block.successOdds?.toString(),
          duration_band_min: block.durationBandMin?.toString(),
          duration_band_max: block.durationBandMax?.toString()
        }
      },
      
      // Recurrence for recurring blocks
      recurrence: block.recurrenceRule ? 
        [this.convertToRRule(block.recurrenceRule)] : undefined
    };
    
    return await this.calendar.events.insert({
      calendarId: await this.getCoachCalendarId(),
      requestBody: event
    });
  }
}
```

### Webhook Handler

```typescript
// app/api/webhooks/google-calendar/route.ts
export async function POST(req: Request) {
  const channelId = req.headers.get('X-Goog-Channel-ID');
  const resourceState = req.headers.get('X-Goog-Resource-State');
  const token = req.headers.get('X-Goog-Channel-Token');
  
  // Verify webhook token
  if (!await verifyWebhookToken(token)) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  // Process calendar change
  if (resourceState === 'exists') {
    await processCalendarUpdate(channelId);
  }
  
  return new Response('OK', { status: 200 });
}
```

## 2. OpenAI Integration

### API Client Setup

```typescript
// lib/integrations/openai.ts
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  organization: process.env.OPENAI_ORG_ID,
  maxRetries: 3,
  timeout: 30000, // 30 seconds
});

export class OpenAIService {
  private rateLimiter: RateLimiter;
  
  constructor() {
    // Rate limiting: 10,000 tokens/min, 100 requests/min
    this.rateLimiter = new RateLimiter({
      tokensPerMinute: 10000,
      requestsPerMinute: 100
    });
  }
  
  async runAgent(
    agentType: AgentType,
    prompt: string,
    context: any,
    tools?: Tool[]
  ): Promise<AgentResponse> {
    await this.rateLimiter.waitForCapacity();
    
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: this.getSystemPrompt(agentType)
          },
          {
            role: 'user',
            content: JSON.stringify({ prompt, context })
          }
        ],
        tools: tools?.map(t => ({
          type: 'function',
          function: t.definition
        })),
        tool_choice: 'auto',
        temperature: this.getTemperature(agentType),
        max_tokens: 2000,
        response_format: { type: 'json_object' },
        seed: this.getSeed(agentType), // For reproducibility
        user: context.userId // For abuse monitoring
      });
      
      // Track usage
      await this.trackUsage({
        userId: context.userId,
        agentType,
        promptTokens: completion.usage.prompt_tokens,
        completionTokens: completion.usage.completion_tokens,
        totalCost: this.calculateCost(completion.usage)
      });
      
      return this.parseResponse(completion);
      
    } catch (error) {
      if (error.status === 429) {
        // Rate limited, exponential backoff
        await this.handleRateLimit(error);
        return this.runAgent(agentType, prompt, context, tools);
      }
      
      if (error.status === 503) {
        // Service unavailable, fallback to cached or rule-based
        return this.getFallbackResponse(agentType, context);
      }
      
      throw error;
    }
  }
  
  // Streaming for real-time responses
  async streamAgent(
    agentType: AgentType,
    prompt: string,
    onChunk: (chunk: string) => void
  ) {
    const stream = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [/* ... */],
      stream: true
    });
    
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        onChunk(content);
      }
    }
  }
}
```

### Cost Management

```typescript
class OpenAICostTracker {
  private readonly COSTS = {
    'gpt-4-turbo': {
      prompt: 0.01 / 1000,    // $0.01 per 1K tokens
      completion: 0.03 / 1000  // $0.03 per 1K tokens
    }
  };
  
  async trackAndAlert(usage: Usage) {
    const dailyCost = await this.getDailyCost();
    const monthlyCost = await this.getMonthlyCost();
    
    // Alert if approaching limits
    if (dailyCost > process.env.DAILY_COST_LIMIT * 0.8) {
      await this.sendCostAlert('daily', dailyCost);
    }
    
    if (monthlyCost > process.env.MONTHLY_COST_LIMIT * 0.8) {
      await this.sendCostAlert('monthly', monthlyCost);
      // Switch to fallback mode
      await this.enableFallbackMode();
    }
  }
}
```

## 3. Nutrition API Integration

### Multi-Provider Strategy

```typescript
// lib/integrations/nutrition/index.ts
export class NutritionResolver {
  private providers: NutritionProvider[];
  
  constructor() {
    this.providers = [
      new USDAProvider(),      // Primary - free, comprehensive
      new NutritionixProvider(), // Fallback - branded foods
      new EdamamProvider()      // Recipe analysis
    ];
  }
  
  async lookup(foodItem: string, grams: number): Promise<NutritionData> {
    // Try providers in order
    for (const provider of this.providers) {
      try {
        const result = await provider.lookup(foodItem, grams);
        if (result.confidence > 0.7) {
          return this.cacheAndReturn(result);
        }
      } catch (error) {
        console.warn(`Provider ${provider.name} failed:`, error);
        continue;
      }
    }
    
    // Fallback to approximation
    return this.approximateNutrition(foodItem, grams);
  }
}

// USDA FoodData Central
class USDAProvider implements NutritionProvider {
  private readonly API_KEY = process.env.USDA_API_KEY;
  private readonly BASE_URL = 'https://api.nal.usda.gov/fdc/v1';
  
  async lookup(foodItem: string, grams: number) {
    // Search for food
    const searchResponse = await fetch(
      `${this.BASE_URL}/foods/search?query=${encodeURIComponent(foodItem)}&api_key=${this.API_KEY}`
    );
    
    const searchData = await searchResponse.json();
    if (!searchData.foods?.length) {
      throw new Error('Food not found');
    }
    
    // Get detailed nutrition
    const fdcId = searchData.foods[0].fdcId;
    const detailResponse = await fetch(
      `${this.BASE_URL}/food/${fdcId}?api_key=${this.API_KEY}`
    );
    
    const foodDetail = await detailResponse.json();
    
    return this.parseNutrition(foodDetail, grams);
  }
  
  private parseNutrition(data: any, grams: number): NutritionData {
    const nutrients = data.foodNutrients || [];
    const factor = grams / 100; // Convert from per 100g
    
    return {
      canonicalId: `usda_${data.fdcId}`,
      name: data.description,
      calories: this.getNutrient(nutrients, 'Energy', factor),
      macros: {
        protein_g: this.getNutrient(nutrients, 'Protein', factor),
        carbs_g: this.getNutrient(nutrients, 'Carbohydrate', factor),
        fat_g: this.getNutrient(nutrients, 'Total lipid', factor),
        fiber_g: this.getNutrient(nutrients, 'Fiber', factor)
      },
      micros: {
        iron_mg: this.getNutrient(nutrients, 'Iron', factor),
        calcium_mg: this.getNutrient(nutrients, 'Calcium', factor),
        omega3_mg: this.getNutrient(nutrients, 'Omega-3', factor),
        folate_mcg: this.getNutrient(nutrients, 'Folate', factor)
      },
      source: 'usda',
      confidence: 0.95
    };
  }
}

// Nutritionix for branded foods and barcodes
class NutritionixProvider implements NutritionProvider {
  private readonly APP_ID = process.env.NUTRITIONIX_APP_ID;
  private readonly API_KEY = process.env.NUTRITIONIX_API_KEY;
  private readonly BASE_URL = 'https://trackapi.nutritionix.com/v2';
  
  async lookupBarcode(barcode: string): Promise<NutritionData> {
    const response = await fetch(
      `${this.BASE_URL}/search/item?upc=${barcode}`,
      {
        headers: {
          'x-app-id': this.APP_ID,
          'x-app-key': this.API_KEY
        }
      }
    );
    
    const data = await response.json();
    return this.parseNutrition(data.foods[0]);
  }
  
  async analyzePhoto(photoBase64: string): Promise<NutritionData[]> {
    // Visual food recognition
    const response = await fetch(
      `${this.BASE_URL}/natural/nutrients`,
      {
        method: 'POST',
        headers: {
          'x-app-id': this.APP_ID,
          'x-app-key': this.API_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          query: 'analyze photo',
          photo: photoBase64
        })
      }
    );
    
    const data = await response.json();
    return data.foods.map(this.parseNutrition);
  }
}

// Edamam for recipe analysis
class EdamamProvider implements NutritionProvider {
  private readonly APP_ID = process.env.EDAMAM_APP_ID;
  private readonly API_KEY = process.env.EDAMAM_API_KEY;
  private readonly BASE_URL = 'https://api.edamam.com/api/nutrition-details';
  
  async analyzeRecipe(recipe: Recipe): Promise<NutritionData> {
    const response = await fetch(
      `${this.BASE_URL}?app_id=${this.APP_ID}&app_key=${this.API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: recipe.title,
          ingr: recipe.ingredients.map(i => 
            `${i.quantity} ${i.unit} ${i.name}`
          )
        })
      }
    );
    
    const data = await response.json();
    
    return {
      canonicalId: `edamam_recipe_${data.uri}`,
      name: recipe.title,
      calories: data.calories,
      macros: {
        protein_g: data.totalNutrients.PROCNT?.quantity,
        carbs_g: data.totalNutrients.CHOCDF?.quantity,
        fat_g: data.totalNutrients.FAT?.quantity,
        fiber_g: data.totalNutrients.FIBTG?.quantity
      },
      micros: {
        iron_mg: data.totalNutrients.FE?.quantity,
        calcium_mg: data.totalNutrients.CA?.quantity,
        omega3_mg: data.totalNutrients.FAPU?.quantity,
        folate_mcg: data.totalNutrients.FOLDFE?.quantity
      },
      source: 'edamam',
      confidence: 0.9
    };
  }
}
```

## 4. OR-Tools Constraint Solver (Python Service)

### Python Solver Service

```python
# services/constraint-solver/solver.py
from fastapi import FastAPI, HTTPException
from ortools.sat.python import cp_model
from pydantic import BaseModel
from typing import List, Optional
import redis
import json

app = FastAPI()
redis_client = redis.Redis(host='localhost', port=6379, db=0)

class Block(BaseModel):
    id: str
    title: str
    start_time: int  # Unix timestamp
    end_time: int
    duration_min: int
    duration_max: int
    firmness: str  # 'hard', 'soft', 'optional'
    is_keystone: bool
    anchor_time: Optional[int]

class Constraints(BaseModel):
    max_occupied_minutes: int
    buffer_minutes: int = 5
    blast_radius_blocks: int = 3
    blast_radius_minutes: int = 45

class SolverRequest(BaseModel):
    blocks: List[Block]
    constraints: Constraints
    objective: str = 'minimize_movement'

@app.post("/solve")
async def solve_schedule(request: SolverRequest):
    # Check cache
    cache_key = f"solver:{hash(json.dumps(request.dict()))}"
    cached_result = redis_client.get(cache_key)
    if cached_result:
        return json.loads(cached_result)
    
    try:
        result = run_solver(request)
        
        # Cache for 2 minutes
        redis_client.setex(cache_key, 120, json.dumps(result))
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

def run_solver(request: SolverRequest):
    model = cp_model.CpModel()
    
    # Create variables
    starts = {}
    ends = {}
    durations = {}
    
    for block in request.blocks:
        # Start time variable
        starts[block.id] = model.NewIntVar(
            0, 24 * 60,  # 0 to 24 hours in minutes
            f'start_{block.id}'
        )
        
        # Duration variable (elastic)
        durations[block.id] = model.NewIntVar(
            block.duration_min,
            block.duration_max,
            f'duration_{block.id}'
        )
        
        # End time = start + duration
        ends[block.id] = model.NewIntVar(
            0, 24 * 60,
            f'end_{block.id}'
        )
        
        model.Add(ends[block.id] == starts[block.id] + durations[block.id])
        
        # Hard constraints (immovable)
        if block.firmness == 'hard':
            model.Add(starts[block.id] == block.start_time // 60)
            model.Add(ends[block.id] == block.end_time // 60)
        
        # Keystone constraints (±15 min)
        if block.is_keystone and block.anchor_time:
            anchor_minutes = block.anchor_time // 60
            model.Add(starts[block.id] >= anchor_minutes - 15)
            model.Add(starts[block.id] <= anchor_minutes + 15)
    
    # Buffer constraints
    for i in range(len(request.blocks) - 1):
        block1 = request.blocks[i]
        block2 = request.blocks[i + 1]
        
        # Ensure buffer between blocks
        model.Add(
            starts[block2.id] >= ends[block1.id] + request.constraints.buffer_minutes
        )
    
    # Occupancy cap constraint
    total_duration = sum(durations.values())
    model.Add(total_duration <= request.constraints.max_occupied_minutes)
    
    # Objective function
    if request.objective == 'minimize_movement':
        # Minimize total displacement from original times
        movement = sum([
            model.NewAbsVar(starts[b.id] - b.start_time // 60)
            for b in request.blocks
            if b.firmness != 'hard'
        ])
        model.Minimize(movement)
    
    # Solve
    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 0.08  # 80ms limit
    
    status = solver.Solve(model)
    
    if status in [cp_model.OPTIMAL, cp_model.FEASIBLE]:
        solution = {
            'status': 'solved',
            'blocks': []
        }
        
        for block in request.blocks:
            solution['blocks'].append({
                'id': block.id,
                'start_time': solver.Value(starts[block.id]) * 60,
                'end_time': solver.Value(ends[block.id]) * 60,
                'duration': solver.Value(durations[block.id])
            })
        
        solution['stats'] = {
            'solve_time_ms': solver.WallTime() * 1000,
            'objective_value': solver.ObjectiveValue() if status == cp_model.OPTIMAL else None
        }
        
        return solution
    else:
        return {
            'status': 'infeasible',
            'reason': get_infeasibility_reason(model, solver)
        }

# Connect from Next.js
class ConstraintSolverClient:
    def __init__(self):
        self.base_url = process.env.SOLVER_SERVICE_URL || 'http://localhost:8001'
    
    async validateSchedule(blocks: Block[], constraints: Constraints):
        response = await fetch(`${this.base_url}/solve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                blocks,
                constraints,
                objective: 'validate_only'
            })
        })
        
        const result = await response.json()
        return result.status === 'solved'
```

## 5. Analytics & Monitoring

### DataDog Integration

```typescript
// lib/integrations/datadog.ts
import { StatsD } from 'hot-shots';

const dogstatsd = new StatsD({
  host: process.env.DD_AGENT_HOST,
  port: 8125,
  prefix: 'timeapp.',
  globalTags: {
    env: process.env.NODE_ENV,
    version: process.env.APP_VERSION
  }
});

export class Metrics {
  // Performance metrics
  static timing(metric: string, duration: number, tags?: string[]) {
    dogstatsd.timing(metric, duration, tags);
  }
  
  // Business metrics
  static increment(metric: string, value: number = 1, tags?: string[]) {
    dogstatsd.increment(metric, value, tags);
  }
  
  // Track AI usage
  static trackAICall(agent: string, tokens: number, cost: number) {
    dogstatsd.increment('ai.calls', 1, [`agent:${agent}`]);
    dogstatsd.gauge('ai.tokens', tokens, [`agent:${agent}`]);
    dogstatsd.gauge('ai.cost', cost, [`agent:${agent}`]);
  }
  
  // Track schedule operations
  static trackReflow(result: 'applied' | 'rejected', blocksAffected: number) {
    dogstatsd.increment('schedule.reflow', 1, [`result:${result}`]);
    dogstatsd.histogram('schedule.blocks_affected', blocksAffected);
  }
}

// Usage in API routes
export async function POST(req: Request) {
  const startTime = Date.now();
  
  try {
    const result = await processRequest(req);
    
    Metrics.timing('api.request', Date.now() - startTime, ['endpoint:schedule']);
    Metrics.increment('api.success');
    
    return Response.json(result);
    
  } catch (error) {
    Metrics.increment('api.error', 1, [`error:${error.code}`]);
    throw error;
  }
}
```

## Environment Configuration

```bash
# .env.local

# Google Calendar
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxx
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback

# OpenAI
OPENAI_API_KEY=sk-xxx
OPENAI_ORG_ID=org-xxx
DAILY_COST_LIMIT=10
MONTHLY_COST_LIMIT=100

# Nutrition APIs
USDA_API_KEY=xxx
NUTRITIONIX_APP_ID=xxx
NUTRITIONIX_API_KEY=xxx
EDAMAM_APP_ID=xxx
EDAMAM_API_KEY=xxx

# Constraint Solver
SOLVER_SERVICE_URL=http://localhost:8001

# Monitoring
DD_AGENT_HOST=localhost
SENTRY_DSN=https://xxx@xxx.ingest.sentry.io/xxx

# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/timeapp
REDIS_URL=redis://localhost:6379
```

This comprehensive integration guide covers all the third-party services needed for your AI-powered time management app.