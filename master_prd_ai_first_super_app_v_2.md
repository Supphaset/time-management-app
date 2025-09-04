# Master PRD — AI-First Super App v2.1 (No-Wearables Phase)

## 0) Purpose & Operating Defaults
Build a fully AI-powered, outcome-driven planner that unifies time, goals, workouts, and **card-based nutrition**. Changes apply **immediately** with transparent diffs and strict guardrails.

**Defaults**
- Immediate Mode (no batching)  
- Throttle: ≤ **1 reflow / 30 min**  
- Blast radius: **≤ 3 blocks OR ≤ 45 moved minutes**  
- Buffers: **≥ 5 min** between non-sleep blocks  
- Occupancy cap: **≤ 80%** waking time (per DayType)  
- Keystone never dropped; Micro-Commit + Ledger ≤72h  
- Google Calendar: **Primary read** (busy = Hard), **Coach Planner** secondary **write**

---

## 1) Objectives & Success
**Objectives**
1) Outcome-first plans (Outcome Tokens + Elastic Blocks) that adapt to context with minimal churn.  
2) Explainable automation: each change is diffed, reasoned, solver-validated, and fast.  
3) Health that sticks: periodized workouts (with Mobility fallback) and API-backed nutrition that hits daily macros & weekly micro coverage.

**North Star**  
% of active days where **Success-Odds-Weighted Goal Thrust** ≥ target.

**Key KPIs**  
Adherence ±15m; minutes moved per planned hour (churn); apply rate ≥50%; Stability Score median ≥70; ledger scheduled ≤72h ≥75% & clearance ≥70%; workout adherence (incl. short-sleep days); nutrition adherence (macros ±10% ≥5 days/week); Brier ≤0.20 by day 14; undo rate ↓; “Always do this” rule adoption.

---

## 2) Scope
**In-scope (this phase, no wearables/CGM)**
- **Signals (no wearables):** calendar density, optional desktop categories (opt-in), commute/location, nutrition logs, **manual Energy tag** (Low/Normal/Peak), **Short-Sleep** toggle.
- **Agents:** Planner, Health, Meal, Context (Comms optional).  
- **Solver:** OR-Tools validator for all diffs.  
- **Outcome Tokens & Elastic Blocks** (min–max durations).  
- **Success Odds** model (uses time-of-day + Energy tag + workload heuristics).  
- **Explainable Reflow v2** (Immediate Mode; throttle + blast).  
- **Two-Track Recovery:** Micro-Commit (5–10m, partial credit) + Make-Up Ledger (≤72h in Consistency Windows).  
- **AI-Generated Meal Plan** (button, no chat): **card-based** with **Nutrition Resolver API**.  
- **Recurrence** (RRULE + exceptions + timezone/travel).  
- **Google Calendar RW** integration.

**Out-of-scope (v2.1)**  
Moving Hard; silent major changes; team calendar write; wearables/CGM.

---

## 3) Users & JTBD
Knowledge workers, founders/engineers, health-minded pros who time-block.

**Jobs-to-be-done**: keep the day realistic without micromanaging; put top goals in peak windows; maintain workouts & meals; recover from slips; see/apply everything with one tap (app + GCal).

---

## 4) Guardrails & Policies
- **Firmness:** Hard (immovable), Soft (flex), Optional (drop/micro). Primary GCal busy = Hard.  
- **Keystone:** never dropped; slide ±15m; micro last resort.  
- **Immediate Mode:** apply now; **Throttle 30m**; **Blast radius** caps; Undo 5s.  
- **Explainability:** every apply shows diff, reasons, guardrail footer.  
- **Health rules:** Short-Sleep → Strength→Mobility (20–30m); avoid heavy meal ≤60m pre-Strength; keep post-workout protein window (+≤60m).  
- **Nutrition safety:** allergens honored; estimates labeled; provenance shown.

---

## 5) Functional Requirements

### 5.1 Signals & Feature Store (no wearables)
**Inputs:** calendar load, desktop app categories (opt-in), location/commute, nutrition logs, **manual Energy & Short-Sleep tags**.  
**Derived:**  
- **Energy Proxy** (circadian prior + manual tag + workload heuristics)  
- **Focus Friction Score** (meeting density + context switches)  
- **Slot Success Odds** per block type & time

**Acceptance:** Energy ribbon updates ≤1 min after tag change; odds chips compute <50ms on render.

---

### 5.2 Outcome Tokens & Elastic Blocks
Block carries `outcome_token {type:text|sets|task, target, unit}` and `duration_band_min/max`.  
**Preference order:** preserve outcome → shrink within band → Micro-Commit + Ledger → drop Optional.  
**Acceptance:** ≥80% of conflicts resolved without losing outcomes when bands allow.

---

### 5.3 Success Odds Model
Bayesian/contextual bandit per user; features: time-of-day, Energy Proxy, Friction, block type, history; online updates from adherence & (un)dos.  
**Acceptance:** Brier ≤0.20 by day 14; explainer top-3 drivers in ≤100ms.

---

### 5.4 Multi-Agent Orchestration + Constraint Solver
**Agents:**  
- Planner (goals→milestones→elastic blocks),  
- Health (periodization, soreness handling, Mobility & fueling windows),  
- Meal (suggest 2–3 options per slot, pantry/use, macros & micros),  
- Context (monitors signals; raises minimal diffs),  
- Comms (optional: parse invites → accept suggestion + auto-block).

**Solver:** validates **no Hard moves**, buffers, cap, anchors/peaks ±60m, throttle, blast. If invalid: Minimal Reflow (prep-micro + ledger) or require Planner.  
**Acceptance:** 100% of applied diffs pass solver; solver ≤80ms P95; propose <2s P95; apply <300ms P95.

---

### 5.5 Explainable Reflow v2 (Immediate Mode)
**Algorithm:**  
1) Freeze Hard + Keystone → 2) restore buffers → 3) compact Soft 20% (min 5m) → 4) Optional→Micro-Commit (5–10m) + Ledger ≤72h → 5) Short-Sleep health swaps + meal shift (±≤30m) → 6) score by **Goal Thrust × Odds − Movement Cost** → 7) validate throttle/blast → Apply now (Undo 5s) → write to Coach Planner.

**UI:** diff card with changes + “Why-this”; guardrail footer shows caps & scope.

---

### 5.6 AM Plan Slate / PM Retro
**AM (2 min):** 3 options (Balanced · Focus-first · Health-first) with cap, per-goal hours, odds deltas.  
**PM (60s):** adherence & wins; ledger/workouts; propose one **Always do this** rule (Undoable).  
**Acceptance:** slate render <1s; apply <300ms; retro proposes exactly one actionable rule.

---

### 5.7 **AI-Generated Meal Plan (Cards + Nutrition API)**
**Entry points:** Health button + Today quick chip. **No chat required.**  
**Prompt bar (collapsible):** **Have** (ingredients/leftovers/appliances) + **Want** (cuisine, cook/buy, prep cap, exclusions/allergens, budget, macro bias, Energy tag, Short-Sleep). Apply to meal/day/week.

**Flow:**  
1) Macro budget + micro coverage (iron, calcium, omega-3/ALA, folate, fiber)  
2) LLM proposes structured **MealCandidates** (title + ingredients + grams)  
3) **Nutrition Resolver API** returns macros/micros + provenance  
4) **Validator** (timing, allergens, pre-Strength rule, post-workout protein, buffers, cap)  
5) Show **2–3 DayMealPlanCards** → **Schedule All** or per-meal **Schedule/Customize/Swap/Re-generate/+Grocery/Favorite**

**Cards:**  
- **DayMealPlanCard:** label; totals; coverage meter; referenced MealCards; actions (ScheduleAll, RegenerateMeal, Adjust Portions, Create Grocery List).  
- **MealCard:** cook/buy; cook_time; kcal; macros/micros; portioning (grams); ingredients with pantry flags; badges; “Why-this” bullets; actions; **Nutrition Diff** on customize before Apply.

**Acceptance:** plan variants <2s P95; per-meal regenerate <1s P95 (cache); cards show live macros/micros + reasons; scheduling respects buffers & cap; pantry/grocery update instantly.

---

### 5.8 Recurrence Engine
**RRULE:** FREQ/INTERVAL/BYDAY/BYHOUR/MINUTE/COUNT/UNTIL; per-instance exceptions (RECURRENCE-ID).  
**TZ/Travel:** default shift to local TZ; option to pin to home TZ.  
**GCal series:** write RRULE to Coach Planner; instance drags ≤±60m accepted.  
**Acceptance:** create/edit recurring Keystone/Workout/Meal; instances visible; exceptions respected; GCal series consistent.

---

### 5.9 Google Calendar RW
**Read:** Primary (Hard). **Write:** Coach Planner (single-day or series).  
**Drag acceptance:** Coach Planner + Soft/Optional + shift ≤±60m → accept & re-validate; else show reflow.  
**extendedProperties.private:** `{ app_block_id, plan_version, firmness, goal_id, outcome, odds, band }`  
**Sync:** poll 2–3 min; dedupe via `app_block_id` + `iCalUID`; Undo restores only our events.  
**Acceptance:** writes ≥99%; rejected drags show safe diff.

---

## 6) UX Requirements
**Today:** Now card (Start/Slide/Shorten/Skip/Micro-Commit), Why-this, Energy ribbon, Odds chips, Diff drawer, Meal suggestions, Workout pick (Mobility on Short-Sleep).  
**Planner:** Tomorrow Propose→Approve; Week grid; drag/resize Soft/Optional; Quick Add with Outcome & band; meters (cap/goals); Conflict solver; Recurrence editor (series vs instance).  
**Goals:** weekly quotas; Keystone; Weekly Themes; Consistency Windows.  
**Health:** AI-Generated Meal Plan; prompt bar; pantry/grocery; nutrition targets; workout templates (periodization).  
**Insights:** adherence ±15m, Goal Thrust, micro-commits saved, ledger clearance, churn; odds calibration (Brier), workout progression, nutrition adherence.  
**Chat (optional adjunct):** Quick chips + action cards; same diffs/guardrails.

Accessibility: WCAG 2.1 AA; keyboard alternatives; live regions for Apply/Undo.

---

## 7) Data Model (key entities)
`User {id, tz, prefs{coach_tone, throttle_min, blast_blocks, blast_minutes}, calendars{primary_id, coach_calendar_id}}`  
`DayType {id, name, occupancy_cap_pct, defaults}`  
`Goal {id, name, weekly_quota_min/max, theme_days[], color}`  
`Keystone {goal_id, block_template, anchor}`  
`Block {id, title, type, goal_id?, start, end, duration, firmness, status, outcome_token{type,target,unit}, duration_band_min/max, odds}`  
`Day {id, date, day_type_id, plan_version, stability_score, aggregates{adherence, thrust}}`  
`SignalSnapshot {ts, energy, friction, freshness}`  
`MicroCommit {id, block_id, minutes, token{type,note}, credit_multiplier}`  
`MakeUpLedger {id, goal_id, minutes_owed, due_by, scheduled_block_id?, created_at, resolved_at?}`  
`ReflowProposal {id, day_id, trigger, diffs[], scope{blocks, minutes_moved}, stability_snapshot}`  
`EditLog {id, ts, actor, action, before_hash, after_hash, guardrails_snapshot}`  
`FoodItem {id, name, locale, portion_units[], per_100g{macros,micros}, source, confidence}`  
`MealLog {id, ts, items[{canonical_id, grams}], totals{...}, source[photo|barcode|text]}`  
`PantryItem {id, food_id, qty, unit, expires?}`  
`GroceryList {id, items[{food_id, qty, unit, substitute?}], week}`  
`Rule {id, predicate, action, confidence}`  
`RecurrenceRule {id, freq, interval, byday[], byhour, byminute, count?, until?}`  
`SeriesInstance {id, series_id, occurrence_ts, exception_payload?}`

---

## 8) APIs (Internal)
`POST /plan/slate { day } → { plans:[{id,label,metrics{cap,thrust,odds},diffs[]}] }`  
`POST /reflow/propose { day_id, now } → { proposal_id, diffs[], scope, stability, footer }`  
`POST /reflow/apply { proposal_id } → { plan_version }`  
`PATCH /blocks/{id} { slide|shorten|convert_micro|set_outcome|set_band }`  
`POST /odds/explain { block_id } → { odds, top_features[] }`  
`POST /ledger/schedule { goal_id, minutes } → { block_id|suggestions[] }`  
`POST /chat/intent { intent, payload } → { diffs[] }`  
**Nutrition Resolver & Meal APIs**  
`POST /nutrition/lookup | /nutrition/recipe/analyze | /nutrition/scale | /nutrition/swap | GET /nutrition/barcode`  
`POST /meal/prompt → { plan_variants: DayMealPlanCard[] }`  
`POST /meal/customize → { MealCard, nutrition_diff }`  
`POST /meal/regenerate → { MealCard[] }`  
`POST /meal/commit → { event_id }`  
`POST /meal/diff/preview → { nutrition_diff }`  
Idempotency: `Idempotency-Key` header (2-min replay window).

---

## 9) Telemetry & Analytics
Events: `plan_slate_viewed`, `plan_selected`, `reflow_proposed`, `reflow_applied`, `undo_used`, `gcal_write_ok`, `gcal_drag_accept`, `gcal_drag_reject`, `micro_commit_created`, `ledger_scheduled`, `odds_shown`, `odds_explained`, `meal_plan_generated`, `meal_card_scheduled`, `meal_customized`, `meal_regenerated`, `nutrition_lookup_ok/fallback`, `grocery_list_created`, `stability_score_updated`, `rule_created`.  
Dashboards: latency P95 (propose/apply/solver), apply rate, Stability median, churn, Brier, nutrition adherence, workout adherence & progression, ledger %, GCal write success.

---

## 10) Security, Privacy, Accessibility
OAuth scopes: Primary read-only; write only to Coach Planner.  
Consent toggles: location, desktop, buddies (no wearables/CGM).  
Data minimization: desktop helper = category only; redact PII in logs.  
Retention: EditLog 30d; telemetry 90d (alpha).  
No silent major changes; high-impact diffs require Apply.  
WCAG 2.1 AA; keyboard alternatives; live announcements.

---

## 11) Non-Functional
Propose <2s P95; solver <80ms P95; apply <300ms P95.  
Uptime 99.9% (alpha); deterministic proposal hashing (2-min cache); tracing for LLM/solver; alert on GCal errors & odds drift.

---

## 12) QA Acceptance Scenarios
1) **Lateness 18m** → outcome preserved, within band; scope ≤3 blocks/≤45m; apply; GCal updated; Undo works.  
2) **Short-Sleep ON** → Strength→Mobility; nearest meal +≤30m; buffers intact.  
3) **New Hard event** → reflow avoids Hard; cap OK.  
4) **GCal drag +30m (Soft)** → accept; re-validate; toast.  
5) **GCal drag +90m** → safe reflow card; throttle enforced.  
6) **No Soft/Optional left** → Minimal Reflow (prep-micro + ledger) or explain refusal.  
7) **AM slate selection** → applies <300ms; events written.  
8) **Odds explain** → top features consistent with model.  
9) **Meal plan (button)** → 2–3 variants <2s; cards show live macros/micros; Schedule All respects windows.  
10) **Customize meal** → Nutrition Diff shown; pantry/grocery updated.  
11) **Create recurring Keystone/Workout/Meal** → series visible; instance move doesn’t alter master; TZ travel handled.  
12) **Write failure** → plan not mutated; retry surfaced; diff pending.

---

## 13) Copy & Micro-UX
- Apply footer: “Applying now—small, safe changes only.”  
- Throttle: “Recent change applied. Apply in **{mm:ss}** or edit in Planner.”  
- Odds start: “High chance now (**{odds}%**). Begin **{outcome}** for **{mins}**?”  
- Health swap: “Recovery signal detected; Mobility keeps streak and readiness.”  
- Nutrition: “+{protein}g protein hits today’s target with this choice.”  
- Series edit: “Change **this instance** or **entire series**?”

---

## 14) Feature Flags & Rollout (alpha)
Flags: `reflow_v2`, `immediate_mode`, `agents`, `solver`, `odds`, `nutrition_cards`, `recurrence`, `gcal_rw`, `desktop_context`, `buddies`.  
Cohort: you + close circle. Kill-switch per feature; monitor latencies, apply rate, GCal errors, odds drift.

---

