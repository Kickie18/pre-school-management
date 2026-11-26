# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Preschool owners, administrators, and teachers in India. They use it on desktop and tablet during the school day to take attendance, talk to parents, log activities, and run fees and operations.

## Product Purpose

Kridashala (UI copy still reads "Kriyo") is a school management console. Its modules are attendance, communication (diary, parent notes, staff connect, notice board), media sharing, child activities, academics, accounts, enquiries, calendar, inventory, history logs, profiles, invites, and ID cards. Success means staff finish routine daily tasks quickly and with confidence.

## Operating Context

- Angular 22 standalone components with signals. All data is fictional demo data kept in `localStorage`. There is no backend.
- Pages are lazy-loaded from `src/app/app.routes.ts`. Shell navigation is defined in `src/app/core/nav.ts`.
- Demo login: any 10-digit mobile number with a password of at least 4 characters, or OTP `1234`.

## Capabilities and Constraints

- Business logic, routes, validations, permissions, data flow, copy, and labels must not change. Visual work is limited to styles, markup classes, and presentation.
- The product began as a copy of another app. The visual identity must not resemble that source.
- Currency is INR (₹). Phone numbers use the +91 format.

## Brand Commitments

- Keep the existing product text exactly as it is, including the "Kriyo" name in the UI copy.
- The user pinned the design references: Linear, Notion, Stripe Dashboard, Vercel, Microsoft Fluent 2, and Atlassian. The target is modern enterprise SaaS.
- The user explicitly asked for a dark-mode toggle.

## Evidence on Hand

- Seed data lives in `src/app/core/seed.ts` and is fictional. No real testimonials, customers, or metrics exist, and none should be invented.

## Product Principles

1. Daily tasks come first: attendance and communication must be scannable in seconds.
2. Behavior never changes for the sake of looks.
3. One calm system across every module, so the console feels coherent.

## Accessibility & Inclusion

WCAG 2.1 AA contrast, visible keyboard focus, respect for `prefers-reduced-motion`, and usable touch targets on tablets.
