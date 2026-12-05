# Design System

## 1. Design System Metadata
- **System Name:** Bauhaus Community System
- **Design Philosophy:** Neo-Brutalism, "Form Follows Function", High-Contrast Geometric Town Square.
- **Source Document:** `.stitch/DESIGN.md`
- **Target Project:** Share Circle Resource Redistribution App (`projects/323421320628624738`)

---

## 2. Design Tokens

### 2.1 Colors

| Token Name | Hex Value | Role | Usage | Source in `DESIGN.md` |
| :--- | :--- | :--- | :--- | :--- |
| `color.primary` | `#1A1A1A` | Primary Black | Borders, headers, offset shadows, primary text | Section 4 |
| `color.background` | `#F5F0E8` | Canvas Background | Page base canvas, body background | Section 4 |
| `color.surface` | `#FDF8F8` | Container Surface | Card surfaces, modal containers | Section 4 |
| `color.donation-green` | `#28A745` | Give / Donate Signal | "Give", "Donate", positive action triggers | Section 4 |
| `color.request-blue` | `#0055FF` | Claim / Request Signal | "Claim", "Request", active focus indicators | Section 4 |
| `color.urgent-red` | `#E63B2E` | Expiration / Hazard | Food expiry alerts, critical warnings | Section 4 |
| `color.accent-yellow` | `#FFCC00` | Highlight & Accent | Active tab fills, hover highlights | Section 4 |
| `color.text.primary` | `#1C1B1B` | Primary Text | Headings, body copy, strong labels | Section 4 |
| `color.text.secondary` | `#615E58` | Secondary Text | Muted metadata, donor subtext | Section 4 |
| `color.border` | `#1A1A1A` | Structural Outline | 3px container borders, dividers | Section 4 |
| `color.surface-container-low` | `#F7F3F2` | Low Surface | Secondary section backgrounds | Section 4 |
| `color.surface-container-high` | `#EBE7E6` | High Surface | Table rows, elevated header strips | Section 4 |

### 2.2 Typography

| Token Name | Font Family | Size | Weight | Line Height | Letter Spacing | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `font.display-lg` | Space Grotesk | 72px | 700 | 1.1 | -0.02em | Main hero banner headings |
| `font.display-md` | Space Grotesk | 48px | 700 | 1.1 | Normal | Section hero titles |
| `font.headline-lg` | Space Grotesk | 32px | 700 | 1.2 | Normal | Page section headings |
| `font.headline-lg-mobile` | Space Grotesk | 24px | 700 | 1.2 | Normal | Mobile section titles |
| `font.body-lg` | Inter | 18px | 400 | 1.6 | Normal | Hero lead text, item detail copy |
| `font.body-md` | Inter | 16px | 400 | 1.5 | Normal | Card text, default body |
| `font.label-bold` | Space Grotesk | 14px | 700 | 1.0 | Normal (UPPERCASE) | Button labels, table headers, tags |
| `font.caption` | Inter | 12px | 500 | 1.4 | Normal | Timestamps, donor location labels |

### 2.3 Spacing

| Token Name | Value | Purpose | Usage |
| :--- | :--- | :--- | :--- |
| `space.base` | 8px | Base spacing unit | Fundamental multiplier |
| `space.xs` | 4px | Micro spacing | Inline icon-to-text gap |
| `space.sm` | 8px | Small gap | Chip padding, tight list gaps |
| `space.md` | 16px | Medium padding | Button padding, card internal gap |
| `space.lg` | 24px | Large padding | Card container padding, grid gutters |
| `space.xl` | 32px | Section gap | Mobile page padding, section gaps |
| `space.2xl` | 48px | Desktop margin | Desktop page side margins |
| `space.3xl` | 64px | Hero margin | Hero section vertical spacing |

### 2.4 Border Radius

| Token Name | Value | Purpose | Usage |
| :--- | :--- | :--- | :--- |
| `radius.none` | 0px | Sharp square geometry | All buttons, cards, inputs, tags, dialogs |
| `radius.full` | 9999px | Circle / Pill | User avatars, active status indicator dots |

### 2.5 Borders

| Token Name | Width | Style | Color | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `border.thick` | 3px | Solid | `#1A1A1A` | Cards, buttons, modals, section dividers |
| `border.input` | 4px | Solid (Bottom) | `#1A1A1A` | Input field bottom borders |
| `border.tag` | 2px | Solid | `#1A1A1A` | Category chips, inline status tags |

### 2.6 Shadows and Elevation

| Token Name | Shadow Spec | Purpose | Usage |
| :--- | :--- | :--- | :--- |
| `shadow.hard-md` | `6px 6px 0px #1A1A1A` | Hard Offset Shadow | Resource cards, primary action buttons |
| `shadow.hard-sm` | `3px 3px 0px #1A1A1A` | Small Offset Shadow | Category tags, dropdown menus |
| `shadow.pressed` | `0px 0px 0px #1A1A1A` | Collapsed Shadow | Active click/press state |

### 2.7 Breakpoints

| Token Name | Value | Target Screen |
| :--- | :--- | :--- |
| `breakpoint.mobile` | `<768px` | Mobile viewports (4 columns, 16px margins) |
| `breakpoint.tablet` | `768px - 1023px` | Tablet viewports (8 columns, 32px margins) |
| `breakpoint.desktop` | `>=1024px` | Desktop viewports (12 columns, 48px margins) |

### 2.8 Z-Index

| Token Name | Value | Purpose |
| :--- | :--- | :--- |
| `z.dropdown` | 1000 | Dropdown menus, popovers |
| `z.sticky` | 1100 | Sticky header, sticky category filter bar |
| `z.modal` | 1300 | Modal dialogs, drawer overlays |
| `z.toast` | 1500 | Toast notification popups |

---

## 3. Layout System
- **Max Content Width:** 1200px.
- **Desktop Grid:** 12 columns, 24px gutters, 48px outer margins.
- **Tablet Grid:** 8 columns, 20px gutters, 32px outer margins.
- **Mobile Grid:** 4 columns, 16px gutters, 16px outer margins.
- **Structure:** Sticky top header (3px bottom border), main content canvas (`#F5F0E8`), 3px solid top-bordered footer.

---

## 4. Component System

### 4.1 Buttons
- **Purpose:** Primary interaction triggers.
- **Anatomy:** Container box (3px border), Uppercase Space Grotesk Bold label, optional icon.
- **Variants:**
  - `Give / Donate`: Fill `#28A745`, Text `#FFFFFF`, Border `#1A1A1A`, 6px shadow.
  - `Claim / Request`: Fill `#0055FF`, Text `#FFFFFF`, Border `#1A1A1A`, 6px shadow.
  - `Highlight`: Fill `#FFCC00`, Text `#1A1A1A`, Border `#1A1A1A`, 6px shadow.
  - `Outline`: Fill `#FFFFFF`, Text `#1A1A1A`, Border `#1A1A1A`, 6px shadow.
- **States:** Default (6px shadow), Hover (Color invert), Pressed (Translate +2px, +2px, 0px shadow).

### 4.2 Inputs
- **Purpose:** Single-line text, email, password entry.
- **Anatomy:** Label (`label-bold`), input box with 4px bottom border `#1A1A1A`, background `#FFFFFF`.
- **States:** Default (Black bottom border), Focus (Bottom border changes to Request Blue `#0055FF`), Error (Bottom border changes to Urgent Red `#E63B2E`).

### 4.3 Forms
- **Structure:** Vertical stack, 24px gap between fields. Labels positioned above input fields. Action buttons aligned full-width on mobile or right-aligned on desktop.

### 4.4 Cards
- **Purpose:** Display resource listings, user stats, and categories.
- **Anatomy:** 3px border `#1A1A1A`, 6px hard shadow, `#FDF8F8` fill, 0px corner radius.
- **Header:** Photo thumbnail framed in 3px border + Category Tag overlay.
- **Body:** Title (Space Grotesk 20px), Description snippet, Expiry Badge (if food), Donor Location Tag.

### 4.5 Navigation
- **Header:** Sticky container, 3px bottom border, Logo (Space Grotesk Bold with Yellow accent block), Desktop links (Uppercase Space Grotesk), Mobile Hamburger trigger.

### 4.6 Tabs
- **Structure:** Horizontal array of rectangular tab blocks (3px border). Active tab filled with Accent Yellow (`#FFCC00`) and Space Grotesk Bold text.

### 4.7 Badges & Chips
- **Category Tag:** 2px border `#1A1A1A`, 0px radius, solid background fill (Yellow, Green, or Blue).
- **Expiry Hazard Block:** Diagonal Red/Black hazard stripe header block with white bold text.

### 4.8 Alerts & Toasts
- **Toast:** Rectangular box, 3px black border, 6px hard shadow, bold heading + body text. Positioned top-right or bottom-right.

### 4.9 Tables
- **Structure:** 3px solid black frame, table header row filled with `#E5E2E1` (`font.label-bold`), row items separated by 3px horizontal lines. Row hover turns entire background `#FFCC00`.

### 4.10 Modals
- **Structure:** Centered overlay container, 3px solid `#1A1A1A` border, 6px hard shadow, solid `#FFFFFF` fill, 0px radius. Header strip with 3px bottom border.

### 4.11 Dropdowns
- **Structure:** Absolute positioned popover box, 3px border, 3px hard shadow, `#FFFFFF` fill, items separated by 2px lines. Hover item turns `#FFCC00`.

### 4.12 Lists
- **Structure:** Vertical array of list items separated by 3px black horizontal dividers.

### 4.13 Loading States
- **Skeleton:** Rectangular blocks with 3px solid `#1A1A1A` border filled with pulse-animating `#E5E2E1`.

### 4.14 Empty States
- **Structure:** 3px solid border container, centered bold heading (Space Grotesk), description, and primary Action Button.

### 4.15 Error States
- **Structure:** Inline alert banner featuring 3px border, `#FFDAD6` fill, `#BA1A1A` text, and "Retry" button.

---

## 5. Interaction States
- **Default:** 3px border, 6px hard offset shadow.
- **Hover:** Background fill inverts or changes shade; shadow stays crisp.
- **Focus:** 3px solid `#0055FF` focus ring around element.
- **Active / Pressed:** Element translates `+2px, +2px` down-right; shadow collapses to 0px.
- **Disabled:** Fill `#E5E2E1`, border `#747878`, text `#615E58`, 0px shadow.

---

## 6. Responsive Rules
- Mobile (<768px): 4-column layout, 16px margins, single-column stacked card feed. Navigation transforms into mobile drawer.
- Tablet (768px-1023px): 8-column layout, 2-column card grid.
- Desktop (>=1024px): 12-column layout, 3-column card grid, 1200px max width.

---

## 7. Accessibility Rules
- **Contrast:** All text combinations exceed WCAG AAA (>7:1 contrast ratio).
- **Keyboard Access:** Tab focus ring (3px `#0055FF`) visible on all interactive components.
- **Touch Targets:** Minimum 48px x 48px interactive target size on touch devices.

---

## 8. Iconography
- Clean geometric line icons, 2.5px - 3px stroke weight, black stroke (`#1A1A1A`). Sizes: 16px, 24px, 32px.

---

## 9. Imagery
- Item photos framed in 3px solid `#1A1A1A` border with 0px corner radius.
- User profile avatars framed in circular 3px solid `#1A1A1A` border (`radius.full`).

---

## 10. Page Patterns
- **Landing Page:** Hero header (Space Grotesk Display Large), asymmetric yellow background blocks, 3-column feature showcase.
- **Explore Feed Page:** Top search bar with 4px bottom border, sticky category tabs, 3-column item card grid.
- **Dashboard Page:** Tabbed layout (3px borders, active tab `#FFCC00`), user activity summary table.

---

## 11. Component Usage Rules
- Use `color.donation-green` strictly for actions related to giving/donating.
- Use `color.request-blue` strictly for actions related to requesting/claiming items.
- Use `color.urgent-red` strictly for food expiration and warning alerts.
- Never add rounded corners (`border-radius > 0px`) to buttons, cards, or inputs (reserve circles strictly for avatars).

---

## 12. Design Consistency Rules
- All borders MUST be 3px solid `#1A1A1A` (except input bottom-borders which are 4px and chip borders which are 2px).
- All offset shadows MUST be solid `#1A1A1A` with 0px blur.
- All headings MUST use Space Grotesk; all body text MUST use Inter.

---

## 13. Stitch Generation Rules
Future Stitch screens generated for Share Circle MUST:
- Apply the Bauhaus Community System design tokens defined herein.
- Use 3px solid black outlines and 6px hard offset shadows.
- Enforce 0px square corners across all card and button geometry.
- Utilize Space Grotesk for titles/labels and Inter for copy.
- Preserve high contrast and solid color blocking.

---

## 14. Source and Traceability
- **Source Stitch Project ID:** `323421320628624738`
- **Source Stitch Project:** `ShareCircle Resource Exchange`
- **Reference Screens Inspected:**
  - `ShareCircle - Welcome` (`7c7e607d886843ed9e31ae2f342d8b81`)
  - `Discover Resources` (`a7cb8f80520e4960abb00962e288ddf3`)
  - `Donor Dashboard` (`05b86346f3bd4ba5ae8a1110a08328ad`)
  - `Recipient Dashboard` (`353e97cf8eb34d80b359b4f6a9710bb3`)
  - `ShareCircle Resource Redistribution App` (`70722aae9f2d4bb9984bd5d974ff9055`)
- **Primary Design Documentation:** `.stitch/DESIGN.md`
- **Design System Specification:** `.stitch/DESIGNSYSTEM.md`
