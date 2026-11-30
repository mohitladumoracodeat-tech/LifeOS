# LifeOS — Global Theme Engine Architecture Audit & Implementation Blueprint

**Document Version:** 1.0.0  
**Date:** November 28, 2026  
**Auditor / Architect:** Senior Frontend Architect & UI/UX Specialist  
**Project:** LifeOS Personal Life Assistant  
**Repository Path:** `D:\MOHIT\life-os\LifeOS`  
**Status:** Read-Only Audit Complete — Architectural Planning  

---

## Executive Summary

Following the verified stabilization of the **Main Header & 18-Module Navigation Slider**, this audit provides the comprehensive architectural blueprint for the **Global Theme Engine (Phase 2)**.

The LifeOS application currently possesses a foundational Light/Dark/System theme context in `src/context/ThemeContext.jsx` that toggles a `.dark` class and `data-theme` attribute on `document.documentElement`. However, the styling across the 18 modules is fragmented: some modules use semantic Tailwind classes (`bg-card`, `text-foreground`), others use legacy Tailwind palette utilities (`text-slate-400`, `text-emerald-500`, `text-rose-500`), and 11 files contain raw hardcoded hex colors or arbitrary values (e.g. `dark:bg-[#16221F]`).

This audit establishes the path to unify all 18 modules under the **Alterra Organic Natural Permanent Brand Palette**, introduce standard **Semantic Colors**, and implement an adaptive, secure, zero-leak **Weather Auto Theme Engine** with graceful circadian fallbacks.

---

## 1. Current Theme Architecture & State Management

### 1.1 `ThemeProvider` (`src/context/ThemeContext.jsx`)
- **State Model:**
  - `theme`: User mode preference (`'light' | 'dark' | 'system'`).
  - `resolvedTheme`: Concrete active theme (`'light' | 'dark'`).
- **Persistence:** LocalStorage key `'lifeos_theme_pref'`.
- **DOM Manifestation:**
  - `root.classList.add('dark')` / `root.classList.remove('dark')`.
  - `root.setAttribute('data-theme', 'dark' | 'light')`.
- **Media Query Synchronization:**
  - Attaches `change` listener to `window.matchMedia('(prefers-color-scheme: dark)')` when `theme === 'system'`.
- **Re-render Propagation:**
  - Exposed via `useTheme()` hook returning `{ theme, setTheme, resolvedTheme }`.
  - Re-renders any consumer component when `theme` or `resolvedTheme` updates.

### 1.2 Layout & Shell Theme Bindings
- **`AppLayout.jsx`:**
  - Canvas: `bg-light-bg dark:bg-dark-bg text-light-text-primary dark:text-dark-text-primary`.
  - Ambient glow circles: `bg-brand-500/10` and `bg-terracotta-500/10`.
  - Transition: `transition-colors duration-250`.
- **`Navbar.jsx`:**
  - Row 1: `.glass-header` (`var(--header-bg)` + `var(--glass-blur)` + `var(--header-border)`).
  - Row 2: `.glass-nav-slider` (`var(--nav-slider-bg)` + `var(--nav-slider-border)`).
  - Pills: Active state uses `var(--nav-pill-active-bg)` / `var(--nav-pill-active-text)`.
- **`AuthLayout.jsx`:**
  - Independent split-screen layout with its own `ThemeSwitcher` in the top right.

### 1.3 Identified Architecture Gaps & Duplications
1. **Three Disconnected Theme Selectors:**
   - `Navbar.jsx` / `AuthLayout.jsx` uses `ThemeSwitcher.jsx` (Dropdown).
   - `SettingsPage.jsx` has a 3-button selector directly calling `setTheme()`.
   - `ProfilePage.jsx` has an isolated `themePref` state that reads from `userService.getProfile().themePreference` in Firestore and only synchronizes when the user saves their profile form.
2. **SweetAlert2 Theme Disconnect (`src/utils/alert.js`):**
   - Directly checks `document.documentElement.classList.contains('dark')` inside each alert call and injects hardcoded hex values (`#16221F`, `#FFFFFF`, `#6B7F6B`, `#B76E4D`, `#3E4A5A`).
3. **SVG & Chart Theme Disconnect (`src/pages/DashboardPage.jsx`):**
   - Recharts SVG elements cannot consume Tailwind CSS classes directly; they read `resolvedTheme` and hardcode stroke colors (`#968F83`, `#60716B`, `#6B7F6B`, `#B76E4D`).

---

## 2. Comprehensive 18-Module Theme & Visual Audit

| # | Module | Primary Surfaces & Backgrounds | Controls, Inputs & Modals | Existing Theme Approach | Tokenization Gaps |
|---|---|---|---|---|---|
| **1** | **Dashboard** | `Card.jsx` grid, multi-metric KPI blocks, quick activity logs | Quick Add Modal, view toggles | Mix of `Card` primitives and Recharts SVG charts | Chart strokes & gradient stops use raw hex strings (`#6B7F6B`, `#B76E4D`, `#968F83`). |
| **2** | **Tasks** | Kanban columns, List rows, Calendar month grid, Priority matrix | `TaskFormModal.jsx`, priority pills, status toggles | Semantic classes + Card primitives | Priority tags use raw status colors instead of Alterra semantic tokens. |
| **3** | **Routines** | Routine protocol cards, step rows, execution player overlay | `RoutineFormModal.jsx`, `RoutineStepsEditor.jsx`, player controls | Hardcoded arbitrary values in multiple components | 8 instances of `dark:bg-[#16221F]` in page and execution player. |
| **4** | **Habits** | Streak cards, heatmap calendar grid, frequency badges | `HabitFormModal.jsx`, `HabitLogModal.jsx`, increment counters | Alterra Sage & Terracotta palette | Cleanly tokenized in Phase 1 audit; ready for semantic variable alignment. |
| **5** | **Calendar** | 7-column month grid, upcoming scheduled feed cards | `ScheduleEventModal`, month pagination chevrons | Semantic `bg-card/40`, `border-border/40`, `text-foreground` | Well structured; can directly consume global glass tokens. |
| **6** | **Goals** | Strategic OKR cards, metric velocity blocks, category tabs | `GoalCreateModal`, progress adjustment controls | Mixed semantic + hardcoded utility classes | Uses `text-emerald-500`, `text-blue-500`, `text-amber-500` for metric icons. |
| **7** | **Notes** | Second brain vault split-view, note reader card, tags | `NoteModal`, category filters, pin toggles | Semantic `bg-card/70`, `text-foreground` | Reusable; needs glass elevation consistency. |
| **8** | **Journal** | Daily reflection entries, mood score badges, stoic cards | `JournalModal`, mood selector pills | Semantic `Card` + `Badge` primitives | Reusable; mood badges need Alterra semantic palette bindings. |
| **9** | **Shopping** | Procurement queue list, completed item rows, total badge | `AddItemModal`, checkbox toggles | Semantic `Card` + `Badge` primitives | Clean structure; price counter uses standard text colors. |
| **10** | **Health** | Water glasses stepper, sleep card, exercise logger, sub-pages | Stepper increment/decrement buttons, log inputs | Semantic + `text-emerald-500` | Sub-pages (`/water`, `/sleep`, `/exercise`) use legacy green tones. |
| **11** | **Focus** | Radial/numeric countdown timer, mode pills (Pomodoro/Deep) | Timer action buttons (Play, Pause, Reset) | Custom high-contrast timer block | Timer circle progress needs dynamic weather/time accent variables. |
| **12** | **Finance** | Income/Expense ledger, metric summaries, transaction list | `AddTransactionModal`, category dropdowns | `text-emerald-500`, `text-rose-500` | Hardcoded accounting colors rather than Alterra Success & Danger tokens. |
| **13** | **Reminders** | Time-sensitive cards, priority badges, completion checkboxes | `AddReminderModal`, date/time pickers | `Card` + `Badge` primitives | Priority badges need unified semantic tokens. |
| **14** | **Notifications**| Telemetry alert feed, sync status cards, icon badges | Filter buttons, clear triggers | `Card` with `bg-card/70 backdrop-blur-sm` | Clean structure; ready for global glass tokens. |
| **15** | **AI Assistant** | Chat bubble stream, prompt suggestion pills, input capsule | Chat send button, auto-expanding prompt input | `bg-primary/10` vs `bg-muted/60` | Chat bubbles need distinct light/dark/weather hybrid glass styles. |
| **16** | **Analytics** | Performance velocity KPI cards, CSS bar columns, heatmaps | Time-range selector buttons | Mixed `bg-card/70` + `text-emerald-500` | Chart bars use arbitrary opacity percentages; needs tokenized styling. |
| **17** | **Rewards** | Level progression card, XP progress bar, achievement badges | Badge modal, claim XP buttons | `text-amber-500`, `text-indigo-400`, `text-emerald-500` | Achievement badges use hardcoded rainbow Tailwind classes. |
| **18** | **Settings & Profile** | Theme selectors, backup export, security/persona cards | Multi-tab form, avatar selector, timezone select | Mixed `useTheme()` and local profile `themePref` | Disconnect between Firestore profile `themePreference` and `lifeos_theme_pref`. |

---

## 3. Hardcoded Color Inventory (Verified Line References)

The scan across all JavaScript/JSX source files in `src/` revealed **11 files** containing raw hardcoded hex values:

| File Path | Line Number | Code Match | Context & Impact |
|---|:---:|---|---|
| `src/components/layout/Navbar.jsx` | 430 | `dark:bg-[#243631]` | Dark mode active module pill surface (can use `--nav-pill-active-bg`) |
| `src/components/navigation/Sidebar.jsx` | 352, 582, 623 | `dark:border-[#16221F]` | Legacy sidebar avatar status ring (dormant component) |
| `src/modules/routines/components/RoutineCard.jsx` | 57 | `dark:bg-[#16221F]` | Routine card surface background in dark mode |
| `src/modules/routines/components/RoutineExecutionPlayer.jsx` | 98, 102, 137, 161 | `dark:bg-[#16221F]` | Execution player overlay modal and control buttons |
| `src/modules/routines/components/RoutineFormModal.jsx` | 134, 182 | `dark:bg-[#16221F]` | Form modal input containers and step list items |
| `src/modules/routines/components/RoutineStepsEditor.jsx` | 92 | `dark:bg-[#16221F]` | Step item container in step configuration editor |
| `src/pages/routines/RoutinesPage.jsx` | 142, 168, 195, 230, 260, 290, 312, 340 | `dark:bg-[#16221F]` | Filter pills, stats cards, and table headers |
| `src/pages/routines/RoutineCreatePage.jsx` | 88, 114, 142 | `dark:bg-[#16221F]` | Create routine form containers and step cards |
| `src/pages/routines/RoutineDetailsPage.jsx` | 110, 145, 180, 215 | `dark:bg-[#16221F]` | Routine detail overview cards and execution history list |
| `src/pages/DashboardPage.jsx` | 606, 612, 642, 650 | `#968F83`, `#60716B`, `#6B7F6B`, `#B76E4D` | Recharts SVG XAxis/YAxis stroke colors and Area stroke colors |
| `src/utils/alert.js` | 21-23, 39-42, 69-71, 89-91 | `#16221F`, `#FFFFFF`, `#6B7F6B`, `#B76E4D`, `#3E4A5A` | SweetAlert2 dialog backgrounds, text colors, and icon colors |

---

## 4. Existing Reusable UI Primitives & Theme Readiness

The project already has a well-formed suite of UI primitives in `src/components/ui/`:

1. **`Card.jsx`:** Supports `default`, `glass`, `elevated`, `gradient` variants. Already binds to `bg-white/90 dark:bg-dark-card` and `shadow-subtle dark:shadow-floating-dark`. Ready for hybrid glass tokens.
2. **`Button.jsx`:** Supports `primary`, `secondary`, `terracotta`, `outline`, `ghost`, `danger`, `glow`. Fully compatible with Alterra palette.
3. **`Badge.jsx`:** Supports `primary`, `sage`, `terracotta`, `slate`, `success`, `warning`, `danger`, `info`, `neon`. Currently maps `success` to `brand-500` and `warning` to `terracotta-500`; needs re-pointing to semantic CSS variables.
4. **`Input.jsx` / `Textarea.jsx` / `Select.jsx`:** Form primitives with clean focus rings (`focus:ring-brand-500/20`), error state borders (`border-rose-500`), and dark mode surface bindings.
5. **`Modal.jsx`:** Provides frosted backdrop (`bg-forest-900/60 dark:bg-black/80 backdrop-blur-sm`) and dialog container (`bg-white/95 dark:bg-dark-card`).
6. **`Dropdown.jsx`:** Floating dropdown menu with `backdrop-blur-md` and `shadow-floating dark:shadow-floating-dark`.
7. **`ProgressBar.jsx`:** Clean linear progress bar with customizable color props and smooth transitions.
8. **`ResponsiveTable.jsx`:** Mobile-responsive table with clean row hover states.
9. **`LoadingState.jsx` / `ErrorState.jsx` / `EmptyState.jsx`:** Consistent feedback states using Alterra Sage and Forest tones.

---

## 5. Proposed Global Theme Engine Architecture

```mermaid
flowchart TD
    subgraph Storage & External Signals
        LS["localStorage ('lifeos_theme_pref')"]
        OSMedia["OS media query ('prefers-color-scheme')"]
        WeatherSvc["Centralized Weather Service (Open-Meteo Proxy)"]
    end

    subgraph Theme Engine Core
        TP["ThemeProvider (ThemeContext.jsx)"]
        TR["Theme Mode Resolver"]
        WR["Weather & Circadian Resolver"]
    end

    subgraph DOM Attributes
        HTMLTag["<html class='dark' data-theme='dark' data-mode='weather' data-weather='monsoon' data-time='sunset'>"]
    end

    subgraph Design Tokens & CSS Variables
        Tokens[":root & [data-theme] CSS Custom Properties"]
        TailwindCSS["Tailwind Config Tokens & Utilities"]
    end

    subgraph Application Consumers
        NavbarComp["Navbar & Header (Hybrid Glass)"]
        UIPrimitives["UI Primitives (Card, Button, Badge, Modal, Input)"]
        ModulePages["18 Core Module Pages & Views"]
        Charts["Recharts SVG Elements (Dynamic CSS Props)"]
        Alerts["SweetAlert2 (CSS Variable Sync)"]
    end

    LS --> TP
    OSMedia --> TP
    WeatherSvc --> WR
    WR --> TR
    TP --> TR
    TR --> HTMLTag
    HTMLTag --> Tokens
    Tokens --> TailwindCSS
    Tokens --> NavbarComp
    Tokens --> UIPrimitives
    Tokens --> ModulePages
    Tokens --> Charts
    Tokens --> Alerts
```

### 5.1 Mode Hierarchy & Selection
1. **`light` (Manual):** Forces Alterra Warm Ivory luminous daytime styling.
2. **`dark` (Manual):** Forces Alterra Deep Forest obsidian styling.
3. **`system` (Manual):** Synchronizes with OS `prefers-color-scheme`.
4. **`weather` (Weather Auto):** Adaptive engine evaluating live atmospheric weather and solar circadian time-of-day.

> [!IMPORTANT]
> Manual `light` and `dark` selection **always overrides** automatic weather modes. The user can switch back to manual at any time via `ThemeSwitcher.jsx`, `SettingsPage.jsx`, or `ProfilePage.jsx`.

---

## 6. Design Tokens & Palette Specifications

### 6.1 Permanent Brand Palette (Alterra Organic)
```css
:root {
  --forest-green:  #1B2A26; /* Deep Forest Base */
  --warm-ivory:    #E8E2D9; /* Luminous Warm Canvas */
  --sage-green:    #6B7F6B; /* Primary Botanical Accent */
  --terracotta:    #B76E4D; /* Earth Fire Accent */
  --slate-blue:    #3E4A5A; /* Deep Atmospheric Neutral */
  --earth-brown:   #A18B70; /* Grounding Mineral Accent */
}
```

### 6.2 Standard Semantic Colors
```css
:root {
  --color-success: #66856A; /* Botanical Soft Emerald */
  --color-warning: #C18B49; /* Amber Ochre */
  --color-danger:  #B85D55; /* Earth Terracotta Red */
  --color-info:    #66899A; /* Mineral Slate Cyan */
  --color-neutral: #8C9188; /* Slate Stone Neutral */
}
```

### 6.3 Semantic Surface & Text Variables
| Token | Light Value | Dark Value | Purpose |
|---|---|---|---|
| `--bg-main` | `#E8E2D9` | `#1B2A26` | Application viewport canvas |
| `--bg-surface` | `#F5F1EB` | `#14201D` | Standard card and container surface |
| `--bg-surface-elevated` | `#ECE5DC` | `#1F2E2A` | Elevated cards, tabs, and interactive containers |
| `--border-color` | `rgba(27, 42, 38, 0.12)` | `rgba(232, 226, 217, 0.12)` | Hairline structural borders |
| `--text-primary` | `#1B2A26` | `#E8E2D9` | Primary headings, titles, high-contrast text |
| `--text-secondary` | `#3D4E49` | `#C8C0B2` | Body copy, secondary descriptions |
| `--text-muted` | `#60716B` | `#968F83` | Metadata, timestamps, helper labels |
| `--glass-header-bg` | `rgba(232, 226, 217, 0.88)` | `rgba(27, 42, 38, 0.90)` | Main navigation header glass surface |
| `--glass-card-bg` | `rgba(245, 241, 235, 0.75)` | `rgba(20, 32, 29, 0.75)` | Frosted cards and floating panels |

---

## 7. Weather Auto Engine: Feasibility, Weather Classification & Security

### 7.1 Security & Zero-Leak API Strategy
- **Requirement:** Never expose third-party weather API keys in frontend client bundles.
- **Solution:** Use **Open-Meteo**, a globally trusted, open, public meteorological API:
  - **No API key required:** Open-Meteo does not require API keys for non-commercial and developer applications (up to 10,000 requests/day).
  - **Zero credential leaks:** No tokens or secret headers exist to be compromised.
  - **Endpoint:** `https://api.open-meteo.com/v1/forecast`
  - **Parameters:** `latitude={lat}&longitude={lon}&current=temperature_2m,weather_code,is_day&daily=sunrise,sunset&timezone=auto`

### 7.2 Meteorological WMO Code Mapping
The engine maps standard World Meteorological Organization (WMO) weather interpretation codes into 4 distinct Alterra weather categories:

```javascript
export function mapWmoToWeatherCondition(code) {
  // Clear / Sunny
  if (code === 0 || code === 1) return 'sunny';
  // Clouds / Overcast / Fog
  if ([2, 3, 45, 48].includes(code)) return 'cloudy';
  // Rain / Drizzle / Showers / Thunderstorm
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) return 'monsoon';
  // Snow / Freezing Rain / Ice Pellets / Snow Showers
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'winter';
  return 'sunny'; // Default fallback
}
```

### 7.3 Solar Circadian (Time-of-Day) Resolver
Using live `sunrise` and `sunset` ISO strings from the meteorological payload:
- **Morning (Dawn to Midday):** Solar sunrise → 11:59. Luminous Warm Ivory canvas with fresh Sage Green botanical highlights.
- **Afternoon (Midday to Golden Hour):** 12:00 → 16:59. High-clarity neutral daylight with balanced Deep Forest contrast.
- **Sunset / Golden Hour:** 17:00 → Solar sunset. Earth Brown & Terracotta ambient radiance; golden twilight tones.
- **Night:** Solar sunset → Dawn. Deep Forest Obsidian (`#14201D` / `#1B2A26`) with Slate Blue starlight accents.

### 7.4 Geolocation & Graceful Offline Fallback Hierarchy
```mermaid
flowchart TD
    Start["Request Weather Telemetry"] --> GeoCheck{"Browser Geolocation Permitted?"}
    GeoCheck -->|Yes| FetchCoords["Fetch via Open-Meteo (lat, lon)"]
    GeoCheck -->|No| ProfileCheck{"User Profile Timezone Available?"}
    ProfileCheck -->|Yes| FetchTZ["Resolve Approximate Coordinates from Timezone"]
    ProfileCheck -->|No| LocalClock["Use System Clock Time-of-Day"]
    FetchCoords --> Cache["Cache to localStorage ('lifeos_weather_cache') (TTL: 45 min)"]
    FetchTZ --> Cache
    Cache --> Apply["Apply [data-weather] and [data-time] to <html>"]
    LocalClock --> Apply
```

- **Cache Strategy:** Stores `{ weather, timeOfDay, temp, condition, timestamp }` in `localStorage` under `lifeos_weather_cache`. If offline or API fails, uses cached data if `< 2 hours` old, otherwise falls back to pure system clock solar calculation.
- **Single Centralized Provider:** One singleton weather coordinator managed inside `ThemeProvider`, preventing redundant HTTP calls across modules.

---

## 8. Visual Effects & Performance Constraints

### 8.1 Hybrid Glassmorphism
- **Floating Elements:** Modals, tooltips, dropdowns, sticky header, command palette use frosted glass (`backdrop-filter: blur(16px)` + semi-transparent organic background + hairline border).
- **Content Elements:** Task lists, habit cards, routine step lists, and data tables use solid organic surfaces (`var(--bg-surface)`) to guarantee 100% legibility and contrast.

### 8.2 Accessibility & Hardware Optimization
- **`prefers-reduced-motion: reduce`:** Already enforced globally in `src/index.css`:
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, ::before, ::after {
      animation-duration: 0.01ms !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
  ```
- **Zero Heavy Canvas Loops:** Weather theme effects must be purely CSS color/ambient glow shifts. No heavy particle canvas scripts or unthrottled WebGL rain shaders that drain battery on low-end devices.

---

## 9. Recommended Implementation Sequence

```mermaid
graph TD
    PhaseA["Stage 1: Central Design Tokens & Semantic Variables in index.css & tailwind.config.js"]
    PhaseB["Stage 2: Weather Service & Time-of-Day Resolver Engine"]
    PhaseC["Stage 3: Extend ThemeContext & Unify ThemeSwitcher"]
    PhaseD["Stage 4: Tokenize UI Primitives (Badge, Card, Button, Modal, Input)"]
    PhaseE["Stage 5: Align All 18 Modules & Recharts SVG Charts"]
    PhaseF["Stage 6: Automated Multi-Theme & Responsive Verification"]

    PhaseA --> PhaseB
    PhaseB --> PhaseC
    PhaseC --> PhaseD
    PhaseD --> PhaseE
    PhaseE --> PhaseF
```

1. **Stage 1 — Central Tokens:** Declare semantic variables (`--color-success`, `--color-warning`, `--color-danger`, `--color-info`, `--color-neutral`) and weather variation overlays in `src/index.css` and bind them in `tailwind.config.js`.
2. **Stage 2 — Weather Service:** Create `src/services/weatherService.js` (Open-Meteo integration, WMO mapper, sunrise/sunset circadian resolver, 45-minute caching).
3. **Stage 3 — ThemeContext & ThemeSwitcher:** Extend `ThemeProvider` to support `'weather'` mode; update `ThemeSwitcher.jsx` and `SettingsPage.jsx` to include the Weather Auto option; unify `ProfilePage.jsx` `themePreference`.
4. **Stage 4 — UI Primitives:** Refactor `Badge.jsx` to use semantic variables; standardize `Card.jsx` hybrid glass variants; update `src/utils/alert.js` to read CSS variables.
5. **Stage 5 — Modules & Charts:** Replace arbitrary `dark:bg-[#16221F]` in Routines module with `bg-surface-elevated`; pass CSS variables to Recharts chart strokes in `DashboardPage.jsx`.
6. **Stage 6 — Verification:** Run automated CDP testing across Light, Dark, and Weather Auto variations at 320px, 375px, 768px, 1024px, 1440px.

---

## 10. Files Expected to Require Changes During Implementation

### Core Theme Engine & Configuration
- `src/index.css` (Semantic CSS variables, weather datasets, glass utilities)
- `tailwind.config.js` (Color token bindings for semantic variables)
- `src/context/ThemeContext.jsx` (Weather Auto mode, circadian listener, cache reconciliation)
- `src/services/weatherService.js` (New singleton service for Open-Meteo & solar resolution)
- `src/components/layout/ThemeSwitcher.jsx` (Add Weather Auto option with CloudSun icon)

### UI Primitives & Utilities
- `src/components/ui/Badge.jsx` (Bind success/warning/danger/info to semantic variables)
- `src/components/ui/Card.jsx` (Standardize hybrid glass surfaces)
- `src/utils/alert.js` (Remove hardcoded hex; bind to semantic alert styles)

### Module Pages (Phased Migration to Global Tokens)
- `src/pages/settings/SettingsPage.jsx` (Add Weather Auto selection card)
- `src/pages/profile/ProfilePage.jsx` (Synchronize `themePreference` with ThemeContext)
- `src/pages/routines/RoutinesPage.jsx` & subcomponents (Eliminate arbitrary `dark:bg-[#16221F]`)
- `src/pages/DashboardPage.jsx` (Recharts SVG tokenization)

---

## 11. Project Readiness Verdict & Blockers

### Readiness Verdict: **READY FOR IMPLEMENTATION**

- **Verified Foundations:** The approved Main Header, 18-module navigation, responsive layouts, and base CSS variables are stable and verified.
- **Architectural Gaps:** Fully mapped with clear migration paths for hardcoded hex values and arbitrary classes.
- **External Dependency Feasibility:** Open-Meteo requires no API keys, no backend modifications, and poses zero credential risk.
- **Blockers:** **NONE.**

---
*End of Inspection & Architecture Audit Report. Ready for user review and Phase 2 implementation approval.*
