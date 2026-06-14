# Design System

## Direction

Black-and-white 1-bit aquarium terminal inspired by late-1980s electronic pets and monochrome desktop widgets. `/文档.svg` is the source artwork for the transparent front glass, gravel bed, and aquatic plants. The visible product uses a corrected front elevation: the perspective side and A/B/C console are cropped out, interrupted edges are completed, and the lid is redrawn as a horizontal front view. Task controls live in a smaller panel below the aquarium.

## Color

- Background: `#050505`
- Ink: `#f7f7f2`
- Muted ink: `#9b9b96`
- Ice blue accent: `#a8e6ff`
- Focus blue: `#d5f5ff`

Use the blue accent only for current progress, selected steps, water level, focus states, and active bubbles. Overtime uses black-and-white inversion rather than a second semantic color.

## Typography

Use a compact monospace stack: `"Courier New", "Songti SC", monospace`. Labels are short, high-contrast, and never smaller than 9px at the base 440px window width.

## Shape And Texture

- Hard pixel edges with no soft gradients or large blur shadows.
- The supplied SVG provides the stepped shell and perspective geometry; do not redraw or substitute its silhouette.
- Checker and dot dithering for gravel, fish tail transitions, and completed states.
- Maximum component radius is 2px; circular forms are reserved for bubbles and physical buttons.

## Interaction

- Aquarium glass is a transparent habitat and status surface, never a form or menu surface.
- Task forms, controls, countdowns, and reminders live in the panel below the aquarium.
- Opening task creation expands the window; starting the timer or returning to the aquarium compacts it automatically. Manual resizing remains available in every state.
- Current task steps appear as bubbles. The active bubble is ice blue.
- Remaining time is shown by a left water gauge plus a numeric countdown.
- Reduced motion disables swimming, bubbling, shaking, and blinking animations.
