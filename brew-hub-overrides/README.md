# BrewHub overrides (optional layer)

This folder is a **placeholder** for product-specific content when you layer this public skill with a private repo.

## What belongs here (private fork)

- Exact RPC names and migration paths for your product
- Table inventory and RLS policy matrix
- Doppler secret key names (not values)
- Runbook links to internal dashboards

## What stays public

- Generic patterns in `patterns/`
- Abstract architecture in `examples/brew-hub-integration.md`
- Anti-patterns that apply to any Supabase deployment

## Install pattern

```bash
# Public base
npx skills add brewhubphl/supabase-specialist

# Private overlay (your org)
npx skills add your-org/brewhub-supabase-overrides --path .agents/skills
```

Agents load `supabase-specialist` first, then read overrides only when the task mentions your product codename.

## Public repo default

This directory intentionally contains no proprietary content. Add a `.gitkeep` or remove files before publishing if you experiment locally.
