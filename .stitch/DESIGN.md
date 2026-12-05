# Project Design Language

## 1. Design System Overview
Share Circle's visual design system—titled **Bauhaus Community System**—is rooted in **Neo-Brutalism** and the foundational Bauhaus ethos of "Form Follows Function." It is crafted for a hyper-local, community-driven resource redistribution ecosystem where clarity, speed of interaction, urgency, and stark visual transparency are essential.

Unlike contemporary commercial SaaS platforms that rely on soft pastel gradients, rounded pill surfaces, and complex drop shadows, Share Circle adopts an unpretentious, high-contrast, industrial digital aesthetic. It utilizes heavy solid outlines (3px), hard-edge offset shadows (6px), sharp 0px square corners, and bold color blocking to create an inviting, sturdy, and high-impact "digital town square."

## 2. Design Principles
- **Form Follows Function:** Every visual element serves an immediate functional purpose. Non-essential decorative flourishes and complex gradients are strictly avoided.
- **High-Contrast Clarity:** Heavy 3px solid black outlines and stark typographic contrast ensure instant legibility across viewports and lighting conditions.
- **Physicality & Tactility:** Interactions mimic mechanical controls. Buttons feature hard 6px offset shadows that compress on click, giving a sense of physical weight and response.
- **Asymmetric Energy:** Grid layouts balance structured alignment with intentional asymmetric overlaps and bold header blocks to emphasize community vigor.
- **Deliberate Organic Contrast:** Sharp 0px square geometry dominates all containers, cards, and buttons, reserving circular geometry exclusively for human elements (user avatars) and status indicators.

## 3. Visual Identity
- **Atmosphere:** Industrial, raw, trustworthy, urgent, community-focused.
- **Surface Treatment:** Solid 100% opaque fills. No background blurs, frosted glass, or multi-stop gradients.
- **Shape Language:** Strictly 0px sharp square corners across all card containers, inputs, buttons, and badges.
- **Line & Border Character:** Dominant 3px solid black (`#1A1A1A`) borders framing all interactive and structural containers.

## 4. Color System

### Primary & Base Colors
- **Primary Black (`color.primary`):** `#1A1A1A` (RGB 26, 26, 26). Used for structural borders, primary text, and offset shadow blocks.
- **Background Canvas (`color.background`):** `#F5F0E8` / `#FDF8F8` (Off-white paper-tone). Reduces eye strain while evoking vintage print bulletins.
- **Surface Container (`color.surface`):** `#FDF8F8` / `#FFFFFF`. Solid white/off-white background for card surfaces and elevated containers.

### Functional Brand Colors
- **Donation Green (`color.donation-green`):** `#28A745`. Dedicated signal for "Give", "Donate", "Share Item", and successful completion states.
- **Request Blue (`color.request-blue`):** `#0055FF`. Dedicated signal for community "Claim", "Request", active chat triggers, and interactive focus states.
- **Urgent Red (`color.urgent-red`):** `#E63B2E`. Reserved for food expiration warnings, critical status badges, and caution hazard blocks.
- **Accent Yellow (`color.accent-yellow`):** `#FFCC00`. High-visibility highlight color for active tab selections, category banners, and hover states.

### Neutral & Surface Variants
- **Surface Container Low:** `#F7F3F2`
- **Surface Container High:** `#EBE7E6`
- **Surface Container Highest:** `#E5E2E1`
- **Text Primary (`color.text.primary`):** `#1C1B1B`
- **Text Muted / Secondary (`color.text.secondary`):** `#615E58` / `#444748`
- **Border Outline (`color.border`):** `#1A1A1A` (3px thick)

## 5. Typography System

The typography scale utilizes **Space Grotesk** for headings and labels to deliver a technical, geometric voice, paired with **Inter** for body copy to ensure optimal readability.

### Display & Headlines (Space Grotesk)
- **Display Large (`font.display-lg`):** 72px / Line Height 1.1 / Weight 700 / Letter Spacing -0.02em / Usage: Hero headers.
- **Display Medium (`font.display-md`):** 48px / Line Height 1.1 / Weight 700 / Usage: Section hero titles.
- **Headline Large (`font.headline-lg`):** 32px / Line Height 1.2 / Weight 700 / Usage: Page section titles.
- **Headline Large Mobile (`font.headline-lg-mobile`):** 24px / Line Height 1.2 / Weight 700 / Usage: Mobile section titles.
- **Label Bold (`font.label-bold`):** 14px / Line Height 1.0 / Weight 700 / Uppercase / Usage: Button labels, category pills, table headers.

### Body & Caption (Inter)
- **Body Large (`font.body-lg`):** 18px / Line Height 1.6 / Weight 400 / Usage: Hero subtext, item detailed descriptions.
- **Body Medium (`font.body-md`):** 16px / Line Height 1.5 / Weight 400 / Usage: Default card copy, list items.
- **Caption (`font.caption`):** 12px / Line Height 1.4 / Weight 500 / Usage: Timestamp badges, donor location tags.

## 6. Spacing System
Built on an **8px base grid** for consistent layout rhythm:
- **Base Unit:** 8px (`space.base`)
- **Micro Spacing:** 4px (`space.xs`), 8px (`space.sm`)
- **Component Spacing:** 16px (`space.md`), 24px (`space.lg`)
- **Container / Section Spacing:** 32px (`space.xl`), 48px (`space.2xl`), 64px (`space.3xl`)
- **Desktop Grid Gutters:** 24px
- **Mobile Margins:** 16px
- **Desktop Margins:** 48px

## 7. Border Radius System
- **Default Radius (`radius.none`):** 0px (Strictly applied to all buttons, input fields, cards, dialogs, dropdowns, and tags).
- **Avatar / Status Dot Radius (`radius.full`):** 9999px (Pill/Circle reserved exclusively for user profile avatars and active online indicators).

## 8. Border System
- **Primary Structural Border (`border.thick`):** 3px solid `#1A1A1A`.
- **Form Input Active Border:** 4px solid `#1A1A1A` (Bottom border treatment).
- **Divider Line:** 3px solid `#1A1A1A`.
- **Subtle Outline:** 2px solid `#1A1A1A` for category tags and inline badge borders.

## 9. Elevation and Shadow System
- **Hard Offset Shadow (`shadow.hard-md`):** Solid `#1A1A1A` block offset by +6px horizontally and +6px vertically with 0px blur (`6px 6px 0px #1A1A1A`).
- **Hard Offset Shadow Small (`shadow.hard-sm`):** +3px horizontally, +3px vertically (`3px 3px 0px #1A1A1A`).
- **Pressed Interaction State:** On active press, the element translates `+2px, +2px` while the shadow collapses to `0px 0px 0px #1A1A1A`, simulating a mechanical button press.

## 10. Layout System
- **Max Container Width:** 1200px (Desktop).
- **Grid Systems:**
  - **Desktop (>=1024px):** 12-column grid, 24px gutters, 48px margins.
  - **Tablet (768px - 1023px):** 8-column grid, 20px gutters, 32px margins.
  - **Mobile (<768px):** 4-column grid, 16px gutters, 16px margins.

## 11. Responsive System
- **Breakpoint Scale:** Mobile (<768px), Tablet (768px - 1023px), Desktop (>=1024px).
- **Layout Behavior:** Grids collapse to single-column stacking on mobile; navigation switches from horizontal bar to full-screen mobile menu drawer with heavy 3px borders.
- **Typography Scale:** Display titles scale down from 72px to 32px on mobile screens.

## 12. Component System

### Buttons
- **Primary Donating Button:** 3px border, `#28A745` fill, `#FFFFFF` text, Space Grotesk Bold, 6px hard offset shadow.
- **Primary Requesting Button:** 3px border, `#0055FF` fill, `#FFFFFF` text, Space Grotesk Bold, 6px hard offset shadow.
- **Accent Highlight Button:** 3px border, `#FFCC00` fill, `#1A1A1A` text, Space Grotesk Bold, 6px hard offset shadow.

### Cards
- **Resource Card:** 3px solid `#1A1A1A` border, 6px hard offset shadow, `#FDF8F8` background. Contains thumbnail image, Category Tag, Title (Space Grotesk), Expiry Warning (if food), and Action Button.

### Input Fields
- **Heavy Bottom-Border Input:** 4px solid `#1A1A1A` bottom border, 0px border-radius, background `#FFFFFF`. Focus state changes bottom border color to `#0055FF`.

### Category Chips / Badges
- **Category Tag:** 2px solid `#1A1A1A` border, 0px radius, solid background color matching category (e.g., Yellow for Books, Green for Food, Blue for Clothes). No offset shadow.

### Caution / Urgency Block
- **Food Expiry Alert Block:** Card header section featuring diagonal hazard stripes (Red `#E63B2E` / Black `#1A1A1A`) with bold white text: "EXPIRING IN 2 HOURS".

## 13. Interaction States
- **Default:** 3px solid border, full fill color, 6px hard offset shadow.
- **Hover:** Text and background color invert or shift tone; offset shadow remains crisp.
- **Focus:** 3px solid `#0055FF` outline ring.
- **Active / Pressed:** Element translates `+2px, +2px` down-right, hard shadow collapses to 0px.
- **Disabled:** Background `#E5E2E1`, border `#747878`, text `#615E58`, 0px shadow.

## 14. Iconography
- **Style:** Clean, geometric line icons with 2.5px - 3px stroke weight to match typography borders.
- **Size Scale:** Small (16px), Medium (24px), Large (32px).

## 15. Imagery
- **Aspect Ratios:** 4:3 for resource item listing photos; 1:1 square for category preview thumbnails.
- **Image Frames:** All images framed inside a 3px solid `#1A1A1A` black border with 0px corner radius.
- **Avatars:** User avatars rendered inside circular frames (`radius.full`) with 3px solid black borders.

## 16. Accessibility
- **Color Contrast:** All primary text (`#1C1B1B`) against background (`#F5F0E8`) meets WCAG AAA standards (>7:1 ratio).
- **Focus Indicators:** Explicit 3px solid blue outline rings on keyboard focus (`Tab`).
- **Touch Targets:** All interactive buttons and touch targets maintain a minimum dimension of 48px x 48px.

## 17. Page Composition Rules
- **Landing Page:** Hero section featuring massive Space Grotesk display text, asymmetric accent yellow blocks, and high-impact category filter cards.
- **Explore / Browse Page:** Top search bar with 4px bottom border, sticky category pill tabs, 3-column responsive card grid.
- **Dashboard:** Tabbed interface with 3px border tabs; active tab filled with Accent Yellow (`#FFCC00`).

## 18. Design Do's
- **DO** use 3px solid black borders on all cards, buttons, and structural containers.
- **DO** use sharp 0px square corners for all UI elements except user avatars.
- **DO** use hard 6px offset shadows (`#1A1A1A`) without blur.
- **DO** use Space Grotesk for headings and Inter for body text.

## 19. Design Don'ts
- **DON'T** use soft drop shadows, blur effects, or rounded pill corners (except avatars).
- **DON'T** use multi-color gradients or pastel background tones.
- **DON'T** use thin <2px borders.
- **DON'T** use subtle low-contrast text colors.

## 20. Stitch Screen References
- **Screen 1:** `ShareCircle - Welcome` (`projects/323421320628624738/screens/7c7e607d886843ed9e31ae2f342d8b81`) - Landing hero, value proposition, featured category blocks.
- **Screen 2:** `Discover Resources` (`projects/323421320628624738/screens/a7cb8f80520e4960abb00962e288ddf3`) - Item grid, search bar, category chips.
- **Screen 3:** `Donor Dashboard` (`projects/323421320628624738/screens/05b86346f3bd4ba5ae8a1110a08328ad`) - Active listings table, create post modal, status tags.
- **Screen 4:** `Recipient Dashboard` (`projects/323421320628624738/screens/353e97cf8eb34d80b359b4f6a9710bb3`) - Saved items, active claims, chat trigger.
- **Screen 5:** `ShareCircle Resource Redistribution App` (`projects/323421320628624738/screens/70722aae9f2d4bb9984bd5d974ff9055`) - Core navigation layout and footer components.

## 21. Design Extraction Notes
- **Direct Observations:** All colors, typography scales, spacing units, border weights (3px), shadow offsets (6px), and sharp corner geometry (0px) were directly extracted from Stitch project metadata (`projects/323421320628624738`) and its embedded `designMd` specification.
- **Inferred Rules:** Mobile breakpoint scaling behavior was derived from the responsive grid parameters in Stitch project settings.
- **Exceptions:** Circles are strictly limited to user profile avatars to maintain organic human identification against industrial geometry.
