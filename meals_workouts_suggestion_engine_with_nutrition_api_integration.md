# Meals & Workouts Suggestion Engine (with Nutrition API Integration)
**Scope:** No wearables/CGM. Uses schedule context, manual **Energy** (Low/Normal/Peak) & **Short‑Sleep** tag, targets, preferences, pantry, and recurrence. Immediate Mode apply; writes to **Coach Planner** (Google Calendar secondary).

---

## Overview
Generate **card‑based** meal and workout suggestions that fit the user’s day and targets. Cards are **structured objects**, never plain text. Every card is validated by a deterministic validator and powered by the **Nutrition Resolver API** for trusted macro/micro data.

**Entry points**
- **Health** page: **AI‑Generated Meal Plan** (Today · Next 7 Days).
- **Today** quick chip: **Meal plan**.
- **Meal slot actions**: Replace/Customize/Re‑generate.

**Outputs**
- **DayMealPlanCard** variants (2–3 per request).  
- **MealCard**s per slot with actions (Schedule, Customize, Swap, Re‑generate, +Grocery, Favorite).  
- **WorkoutCard**s aligned to DayType and tags (Mobility on Short‑Sleep).

---

## User Flow
1) Tap **AI‑Generated Meal Plan**.  
2) Optional prompt bar (**Have / Want**; apply to meal/day/week).  
3) System computes macro budget + micro coverage + windowing.  
4) LLM proposes structured candidates → **Nutrition Resolver** returns macros/micros → **Validator** enforces rules & scores.  
5) Show **2–3 DayMealPlanCards**.  
6) User **Schedule All** or edits individual **MealCard**s (Customize/Swap/Re‑generate).  
7) Apply → Immediate write to **Coach Planner**; pantry/grocery updated; Insights log nutrition adherence.

---

## Prompt Bar (mini form)
**Have** (chips + text): ingredients, leftovers, appliances.  
**Want** (chips + text): cuisine, cook/buy, prep time cap, exclusions/allergens, budget, macro bias (protein priority / lower carb), energy tag, Short‑Sleep.  
**Apply to:** `this_meal | all_meals_today | week`.  
Buttons: **Apply · Clear · Save as Preference** (optional persistence).

---

## Card Schemas

### DayMealPlanCard
```json
{
  "id": "plan_2025-09-04_A",
  "label": "Balanced",
  "day": "2025-09-04",
  "totals": {"kcal": 2200, "protein_g": 160, "carb_g": 210, "fat_g": 70, "fiber_g": 30},
  "coverage": {"iron": 0.9, "calcium": 1.0, "omega3": 0.6, "folate": 0.8, "greens": true, "legumes": false},
  "why_this": ["Hits macros within ±5%","Prep ≤30m","Post‑workout protein window preserved"],
  "meals": ["meal_bf_1","meal_ln_3","meal_dn_2","meal_sn_2"],
  "actions": [
    {"type":"SCHEDULE_ALL","slot_policy":"smart"},
    {"type":"REGENERATE_MEAL","meal_id":"meal_ln_3"},
    {"type":"ADJUST_PORTIONS","delta_pct":10},
    {"type":"CREATE_GROCERY_LIST"}
  ]
}
```

### MealCard
```json
{
  "id":"meal_ln_3",
  "title":"Gochujang Chicken Rice Bowl",
  "cook_time_min":20,
  "cook_or_buy":"cook",
  "kcal":640,
  "macros":{"protein_g":42,"carb_g":70,"fat_g":20,"fiber_g":5},
  "micros":{"iron_mg":2.1,"calcium_mg":80,"omega3_mg":120},
  "portioning":[{"name":"chicken","g":180},{"name":"rice","g":200},{"name":"kimchi","g":60}],
  "ingredients":[
    {"name":"chicken thigh","g":180,"in_pantry":true},
    {"name":"jasmine rice (cooked)","g":200,"in_pantry":true},
    {"name":"gochujang","g":20,"in_pantry":false}
  ],
  "badges":["High‑protein","30m","Pantry‑friendly","Post‑workout refuel"],
  "constraints":{"allergens":[],"pre_strength_friendly":false,"post_workout_ok":true},
  "scheduled_time":"2025-09-04T12:45:00",
  "why_this":["+35g protein toward target","Fits 30m window","Uses pantry"],
  "actions":[
    {"type":"SCHEDULE","at":"2025-09-04T12:45:00"},
    {"type":"CUSTOMIZE","editor_schema":"v1","allowed_swaps":{"carb":["brown rice","quinoa"],"protein":["chicken","tofu","salmon"]}},
    {"type":"REGENERATE","regen_token":"ln_slot_124","strategy":"different_cuisine"},
    {"type":"SWAP","options":["meal_ln_4","meal_ln_5"]},
    {"type":"ADD_TO_GROCERY"},
    {"type":"SAVE_FAVORITE"}
  ]
}
```

### WorkoutCard (excerpt)
```json
{
  "id":"wo_A",
  "title":"Strength A — Lower Focus",
  "duration_min":45,
  "type":"Strength",
  "outcome_token":{"type":"sets","target":"3x5 back squat @70% 1RM"},
  "elastic_band_min":35,
  "elastic_band_max":60,
  "short_sleep_swap_available":true,
  "mobility_alt":{"title":"Mobility — Hips & T‑spine","duration_min":25}
}
```

---

## Nutrition API Integration
**Resolver role:** authoritative macros/micros per item/meal; unit normalization; cooked↔raw yields; provenance & confidence.

### Endpoints
- `POST /nutrition/lookup` → totals for structured items (by grams).  
- `GET /nutrition/barcode?code=...&locale=...` → branded item.  
- `POST /nutrition/recipe/analyze` → parse free‑text lines to totals.  
- `POST /nutrition/scale` → recompute totals for portion changes.  
- `POST /nutrition/swap` → recompute totals after ingredient swap.

**Responses include**: `totals{macros,micros}`, `items[{canonical_id, per_100g, confidence}]`, `flags[]`, `provenance[]`.

**Vendors (behind Resolver):** USDA FoodData Central; Nutritionix/Open Food Facts (barcode); Edamam Nutrition Analysis (recipes). Cache by canonical id + grams.

---

## Meal/Plan Generation Algorithm
```pseudo
inputs = {targets, day windows, Energy tag, Short‑Sleep, preferences, pantry, prompt overrides}
macro_budget = distribute(targets, slots, training_windows)
coverage_ledger = weekly_micro_status(user)
for each slot in windows:
  candidates = LLM.propose(slot, inputs, macro_budget[slot])
  enriched = [ (c, Nutrition.lookup(c.ingredients)) for c in candidates ]
  valid = [ v for v in enriched if Validator.pass(v, rules, allergies, timing) ]
  score = FitScore(v, weights(prompt_overrides))
assemble 2–3 day variants maximizing day‑level MacroFit + Coverage + TimeFit + Diversity
```

**Rules enforced**
- No heavy meal ≤60m pre‑Strength; ensure **post‑workout protein** (≥30–45g) within +60m.  
- Buffers ≥5m; occupancy ≤ cap.  
- Allergens respected; preferences & exclusions.  
- Portion scaling within ±20% unless user overrides.  
- Diversity: limit repeats >2×/week; rotate proteins/cuisines.

**Fit score**  
`0.35 MacroFit + 0.2 TimeFit + 0.15 Preference + 0.15 PantryUse + 0.1 TrainingAlign + 0.05 Diversity − 0.05 CognitiveLoad`  
*Prompt increases Preference + PantryUse weights when applicable.*

---

## Customize / Re‑generate
- **Customize editor**: portion ±, cook/buy, protein/carb swaps, prep cap, spice/cuisine tweak, per‑meal exclusions. Live macros from `/nutrition/scale|swap` and pre‑Apply **Nutrition Diff**.
- **Re‑generate**: same constraints; new candidates; optional strategies: `more_pantry`, `lower_cognitive_load`, `different_cuisine`.

**Nutrition Diff** (for audit & Undo)
```json
{
  "meal_id":"meal_ln_3",
  "before":{"kcal":640,"protein_g":42,"carb_g":70,"fat_g":20},
  "after":{"kcal":590,"protein_g":50,"carb_g":55,"fat_g":18},
  "reason_codes":["MACRO_FIT_IMPROVED","PANTRY_USED","TIME_FIT_OK"],
  "guardrail_footer":"Pre‑strength friendly · Buffers ≥5m · Scope: 1 meal"
}
```

---

## Scheduling & Recurrence
- **Schedule All** → smart slotting around Hard events & workouts; writes to **Coach Planner** (single‑day or RRULE for pinned favorites).  
- **Series vs instance**: edits default to instance; explicit “Change series” prompt for RRULE.

---

## Telemetry
Events: `meal_plan_generated`, `meal_card_scheduled`, `meal_customized`, `meal_regenerated`, `nutrition_lookup_ok`, `nutrition_lookup_fallback`, `grocery_list_created`, `coverage_meter_ok`, `post_workout_window_kept`.

KPIs: nutrition adherence (macros ±10%), coverage ledger (iron/calcium/omega‑3/folate), latency (lookup/plan), apply rate, pantry utilization, diff acceptance.

---

## Acceptance Criteria
- Plan variants render **<2s P95**; per‑meal regenerate **<1s P95** (with cache).  
- Every MealCard shows **live macros/micros** and **Why‑this** bullets (≤3).  
- Scheduling respects buffers & cap; post‑workout window preserved when applicable.  
- Customize always shows a **Nutrition Diff** before Apply; Undo (5s) restores.

---

## Security & Privacy
- Resolver transmits ingredient strings/grams/barcodes only; no PII.  
- Provenance/confidence logged; photos discarded after OCR if user opts in.  
- Locale‑aware labels and units.



---

## 5.10a AI‑Generated Meal Plan (Cards + Nutrition API)
**Entry points**  
- **Health → AI‑Generated Meal Plan** (Today · Next 7 Days) and **Today** quick chip.  
- Per‑meal actions: **Customize · Swap · Re‑generate · Schedule · +Grocery · Favorite**.

**Prompt bar (no chat required)**  
- **Have:** ingredients, leftovers, appliances.  
- **Want:** cuisine, cook/buy, prep time cap, exclusions/allergens, budget, macro bias (protein priority / lower carb), **Energy tag**, **Short‑Sleep**.  
- **Apply to:** `this_meal | all_meals_today | week`.

**Generation & validation**  
1) Macro budget + micro coverage for the day/week (iron, calcium, omega‑3/ALA, folate, fiber).  
2) LLM proposes structured **MealCandidates** (title + ingredients + grams).  
3) **Nutrition Resolver API** returns macros/micros + provenance.  
4) **Validator** enforces rules (allergens, no heavy meal ≤60m pre‑Strength, post‑workout protein window, buffers, occupancy) and scores.  
5) Emit **2–3 DayMealPlanCard** variants (each references **MealCards**).  
6) **Schedule All** or per‑meal Apply → Immediate write to **Coach Planner**; pantry/grocery updated; **Undo (5s)**.

**Acceptance**  
- Plan variants render <2s P95; per‑meal Re‑generate <1s P95 (with cache).  
- Cards always show live macros/micros and 2–3 why‑this reasons.  
- Scheduling respects buffers & cap; **post‑workout window** preserved when applicable.  
- Pantry & grocery list update instantly on Apply.

---

## 8b. Nutrition Resolver & Meal APIs (Internal)
**Resolver** — authoritative macros/micros, unit normalization, cooked↔raw yields, provenance/confidence.

**Endpoints**  
- `POST /nutrition/lookup` → totals for structured items (by grams).  
- `GET /nutrition/barcode?code=..&locale=..` → branded lookup.  
- `POST /nutrition/recipe/analyze` → parse free‑text lines.  
- `POST /nutrition/scale` → recompute totals for portion changes.  
- `POST /nutrition/swap` → recompute totals after an ingredient swap.

**Meal/Plan APIs**  
- `POST /meal/prompt` → `{ plan_variants: DayMealPlanCard[] }` (uses prompt bar + constraints).  
- `POST /meal/customize` → `{ MealCard, nutrition_diff }`.  
- `POST /meal/regenerate` → `{ MealCard[] }`.  
- `POST /meal/commit` → `{ event_id }`.  
- `POST /meal/diff/preview` → `{ nutrition_diff }`.

---

## UX Addendum — Nutrition Cards & Prompt Bar
- **AI‑Generated Meal Plan** button on Health + Today; shows 2–3 Day variants (cards).  
- Collapsible **Have/Want prompt bar** with Apply scope (meal/day/week).  
- Meal cards show macros/micros, 2–3 **why‑this** bullets, badges (High‑protein, Pre‑strength friendly, Post‑workout refuel, Pantry‑friendly).  
- Actions: **Schedule · Customize · Swap · Re‑generate · +Grocery · Favorite**.  
- Apply writes to GCal (Coach Planner) with event description incl. outcome/why‑this; **Undo (5s)**.  
- Day variant supports **Create Grocery List** and **Adjust Portions (+/−10–20%)** before **Schedule All**.

