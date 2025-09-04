# Database Schema - Modular Monolith Design

## Overview
Single PostgreSQL database with clean module boundaries that can be extracted later. Schema designed for performance with the constraint that only one user (you) will use it initially.

## Core Tables

### User Management Module

```sql
-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    timezone VARCHAR(50) NOT NULL DEFAULT 'UTC',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User preferences
CREATE TABLE user_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    coach_tone VARCHAR(50) DEFAULT 'balanced',
    throttle_minutes INTEGER DEFAULT 30,
    blast_radius_blocks INTEGER DEFAULT 3,
    blast_radius_minutes INTEGER DEFAULT 45,
    occupancy_cap_percent INTEGER DEFAULT 80,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Calendar connections
CREATE TABLE calendar_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL, -- 'google', etc.
    primary_calendar_id VARCHAR(255) NOT NULL,
    coach_calendar_id VARCHAR(255), -- where we write events
    access_token TEXT,
    refresh_token TEXT,
    token_expires_at TIMESTAMP WITH TIME ZONE,
    sync_token VARCHAR(255), -- for incremental sync
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Goals & Planning Module

```sql
-- Day types (workday, weekend, etc.)
CREATE TABLE day_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    occupancy_cap_percent INTEGER DEFAULT 80,
    default_wake_time TIME,
    default_sleep_time TIME,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Goals
CREATE TABLE goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    weekly_quota_min INTEGER, -- minutes per week minimum
    weekly_quota_max INTEGER, -- minutes per week maximum
    theme_days VARCHAR(20)[], -- ['monday', 'wednesday']
    color VARCHAR(7), -- hex color
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Keystone blocks (never dropped)
CREATE TABLE keystones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    goal_id UUID REFERENCES goals(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    duration_minutes INTEGER NOT NULL,
    anchor_time TIME, -- preferred time of day
    anchor_flexibility_minutes INTEGER DEFAULT 15,
    recurrence_rule JSONB, -- RRULE data
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Schedule Management Module

```sql
-- Daily plans
CREATE TABLE days (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    day_type_id UUID REFERENCES day_types(id),
    plan_version INTEGER DEFAULT 1,
    stability_score DECIMAL(5,2), -- 0-100
    energy_tag VARCHAR(20), -- 'low', 'normal', 'peak'
    short_sleep BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, date)
);

-- Time blocks
CREATE TABLE blocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day_id UUID NOT NULL REFERENCES days(id) ON DELETE CASCADE,
    goal_id UUID REFERENCES goals(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    block_type VARCHAR(50) NOT NULL, -- 'work', 'workout', 'meal', 'transport'
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    duration_minutes INTEGER NOT NULL,
    firmness VARCHAR(20) NOT NULL DEFAULT 'soft', -- 'hard', 'soft', 'optional'
    status VARCHAR(20) DEFAULT 'scheduled', -- 'scheduled', 'in_progress', 'completed', 'skipped'
    
    -- Outcome tracking
    outcome_token_type VARCHAR(20), -- 'text', 'sets', 'task'
    outcome_token_target VARCHAR(255),
    outcome_token_unit VARCHAR(50),
    
    -- Elastic duration
    duration_band_min INTEGER,
    duration_band_max INTEGER,
    
    -- AI predictions
    success_odds DECIMAL(5,2), -- 0-100
    
    -- External calendar integration
    external_event_id VARCHAR(255), -- Google Calendar event ID
    external_calendar_id VARCHAR(255),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for time-based queries
CREATE INDEX idx_blocks_user_time ON blocks(user_id, start_time, end_time);
CREATE INDEX idx_blocks_day_id ON blocks(day_id);
```

### Recovery & Tracking Module

```sql
-- Micro commits (5-10 min partial completions)
CREATE TABLE micro_commits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    block_id UUID NOT NULL REFERENCES blocks(id) ON DELETE CASCADE,
    minutes_completed INTEGER NOT NULL,
    token_type VARCHAR(20), -- matches outcome_token_type
    token_note TEXT,
    credit_multiplier DECIMAL(3,2) DEFAULT 1.0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Make-up ledger (debt to be scheduled within 72h)
CREATE TABLE makeup_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
    minutes_owed INTEGER NOT NULL,
    due_by TIMESTAMP WITH TIME ZONE NOT NULL,
    scheduled_block_id UUID REFERENCES blocks(id) ON DELETE SET NULL,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Health & Nutrition Module

```sql
-- Nutrition targets and tracking
CREATE TABLE nutrition_targets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    calories_target INTEGER,
    protein_g_target DECIMAL(6,2),
    carbs_g_target DECIMAL(6,2),
    fat_g_target DECIMAL(6,2),
    fiber_g_target DECIMAL(6,2),
    
    -- Micronutrients
    iron_mg_target DECIMAL(6,2),
    calcium_mg_target DECIMAL(6,2),
    omega3_mg_target DECIMAL(6,2),
    folate_mcg_target DECIMAL(6,2),
    
    effective_from DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Food items (from nutrition APIs)
CREATE TABLE food_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    canonical_id VARCHAR(255) UNIQUE NOT NULL, -- from nutrition API
    name VARCHAR(255) NOT NULL,
    locale VARCHAR(10) DEFAULT 'en-US',
    
    -- Per 100g nutrition
    calories_per_100g DECIMAL(8,2),
    protein_g_per_100g DECIMAL(8,2),
    carbs_g_per_100g DECIMAL(8,2),
    fat_g_per_100g DECIMAL(8,2),
    fiber_g_per_100g DECIMAL(8,2),
    iron_mg_per_100g DECIMAL(8,2),
    calcium_mg_per_100g DECIMAL(8,2),
    omega3_mg_per_100g DECIMAL(8,2),
    folate_mcg_per_100g DECIMAL(8,2),
    
    source VARCHAR(50), -- 'usda', 'nutritionix', etc.
    confidence DECIMAL(3,2), -- 0-1
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Meal logs
CREATE TABLE meal_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    block_id UUID REFERENCES blocks(id) ON DELETE SET NULL, -- if scheduled
    meal_type VARCHAR(20), -- 'breakfast', 'lunch', 'dinner', 'snack'
    logged_at TIMESTAMP WITH TIME ZONE NOT NULL,
    
    -- Computed totals
    total_calories DECIMAL(8,2),
    total_protein_g DECIMAL(8,2),
    total_carbs_g DECIMAL(8,2),
    total_fat_g DECIMAL(8,2),
    total_fiber_g DECIMAL(8,2),
    
    source VARCHAR(20) DEFAULT 'manual', -- 'manual', 'photo', 'barcode'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Meal log items
CREATE TABLE meal_log_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meal_log_id UUID NOT NULL REFERENCES meal_logs(id) ON DELETE CASCADE,
    food_item_id UUID NOT NULL REFERENCES food_items(id),
    grams DECIMAL(8,2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Pantry management
CREATE TABLE pantry_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    food_item_id UUID NOT NULL REFERENCES food_items(id),
    quantity DECIMAL(8,2),
    unit VARCHAR(50),
    expires_at DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Grocery lists
CREATE TABLE grocery_lists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255),
    week_starting DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE grocery_list_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grocery_list_id UUID NOT NULL REFERENCES grocery_lists(id) ON DELETE CASCADE,
    food_item_id UUID NOT NULL REFERENCES food_items(id),
    quantity DECIMAL(8,2),
    unit VARCHAR(50),
    is_substitute BOOLEAN DEFAULT FALSE,
    is_purchased BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Workout templates
CREATE TABLE workout_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50), -- 'strength', 'cardio', 'mobility'
    duration_min INTEGER,
    duration_max INTEGER,
    description TEXT,
    exercises JSONB, -- structured exercise data
    periodization_week INTEGER, -- which week in cycle
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### AI & Analytics Module

```sql
-- Signal snapshots (for success odds model)
CREATE TABLE signal_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day_id UUID NOT NULL REFERENCES days(id) ON DELETE CASCADE,
    captured_at TIMESTAMP WITH TIME ZONE NOT NULL,
    
    -- Context signals
    energy_level VARCHAR(20), -- 'low', 'normal', 'peak'
    focus_friction_score DECIMAL(5,2), -- 0-100
    calendar_density DECIMAL(5,2), -- meetings per hour
    location VARCHAR(100),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Reflow proposals and history
CREATE TABLE reflow_proposals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day_id UUID NOT NULL REFERENCES days(id) ON DELETE CASCADE,
    trigger VARCHAR(100), -- what caused the reflow
    
    -- Change scope
    blocks_affected INTEGER,
    minutes_moved INTEGER,
    
    -- Proposal data
    diffs JSONB, -- structured changes
    stability_snapshot DECIMAL(5,2),
    guardrails_passed BOOLEAN,
    
    status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'applied', 'rejected'
    applied_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Edit/action log
CREATE TABLE edit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    actor VARCHAR(50), -- 'user', 'ai_planner', 'ai_health', etc.
    action VARCHAR(100),
    entity_type VARCHAR(50), -- 'block', 'goal', 'meal'
    entity_id UUID,
    before_hash VARCHAR(64), -- for integrity checking
    after_hash VARCHAR(64),
    guardrails_snapshot JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- AI-generated rules
CREATE TABLE ai_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    predicate JSONB, -- conditions when rule applies
    action JSONB, -- what action to take
    confidence DECIMAL(3,2), -- 0-1
    times_suggested INTEGER DEFAULT 0,
    times_applied INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## Indexes for Performance

```sql
-- Time-based queries
CREATE INDEX idx_blocks_user_date ON blocks(user_id, date(start_time));
CREATE INDEX idx_meal_logs_user_date ON meal_logs(user_id, date(logged_at));
CREATE INDEX idx_signal_snapshots_day ON signal_snapshots(day_id, captured_at);

-- Foreign key indexes
CREATE INDEX idx_blocks_goal_id ON blocks(goal_id);
CREATE INDEX idx_micro_commits_block_id ON micro_commits(block_id);
CREATE INDEX idx_makeup_ledger_user_due ON makeup_ledger(user_id, due_by) WHERE resolved_at IS NULL;

-- Calendar sync
CREATE INDEX idx_blocks_external_event ON blocks(external_event_id) WHERE external_event_id IS NOT NULL;
```

## Data Migration Strategy

Since this is a new project:
1. Start with core tables (users, goals, blocks)
2. Add health/nutrition tables as features are implemented
3. Use database migrations for schema changes
4. Seed data for your personal use case

This schema is designed to:
- Support all PRD requirements
- Be performant for single-user initially
- Allow easy extraction to microservices later
- Maintain data integrity with proper foreign keys