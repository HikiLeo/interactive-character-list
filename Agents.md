# AGENTS.md

## Project Philosophy

This project is a browser-based interactive RPG character sheet editor.

The main concept is separating:
1. Artwork
2. Interactive Geometry
3. Game Logic

## Development Rules

- Use TypeScript.
- Keep components modular.
- Do not create monolithic components.
- Do not store user projects on external servers.
- Use IndexedDB for local persistence.
- Keep artwork and interactive geometry independent.
- Preserve original canvas coordinates.
- Never assume that detected contours are valid game objects.
- Allow manual correction of detected geometry.

## Important

The application must work locally.

Do not introduce mandatory authentication.

Do not introduce cloud storage without explicit approval.

Do not implement paid features in the MVP.

Do not sacrifice project architecture for quick visual demos.

## Development Process

- Implement one milestone at a time.
- Test each milestone.
- Update README.md.
- Document known limitations.
- Never claim a feature works without testing it.