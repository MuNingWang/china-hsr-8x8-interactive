# Prototype Instructions

Run the local server yourself and open the preview in the in-app browser. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

## Confirmed product decisions

- Use the selected touch-first map concept: the map is the primary surface and details open in a bottom sheet.
- Support desktop, phone, mouse, keyboard, touch, pinch zoom, and large tap targets.
- A tap on a railway segment opens that segment directly. Corridor buttons open the national-corridor overview; the detail sheet keeps a visible switch between the two levels.
- Keep a visible button that switches between corridor detail and segment detail.
- Search must cover railway lines, passenger stations, and railway junction posts.
- Do not show source links in the main interface yet; keep source metadata in the maintainable data files and documentation.
- Preserve geographic scale with a real latitude/longitude map projection. Route paths may be simplified between verified nodes and must be labeled as such.
- Keep the project approachable for a maintainer without prior HTML-app experience: separate data, components, styles, and Chinese maintenance notes.
