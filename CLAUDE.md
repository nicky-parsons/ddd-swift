# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Domain-Driven Design (DDD) Model Context Protocol (MCP) server for Swift/iOS projects. The goal is to model Swift/iOS codebases structurally using DDD concepts (Aggregates, Commands, Events) rather than treating code like unstructured text.

**Core Philosophy:** Code is structured and self-describing. Swift/iOS has prescriptive patterns (MVVM, protocol-oriented design). This system models these patterns precisely to help AI understand codebases without reading every file.

## Tech Stack

- **Runtime:** Node.js v22.20.0 or better (check .nvmrc)
- **Package Manager:** pnpm (not npm or yarn)
- **Language:** TypeScript with strict mode enabled
- **Testing:** Vitest
- **Code Quality:** ESLint + Prettier (pre-configured rules)
- **MCP SDK:** @modelcontextprotocol/sdk

## Development Commands

```bash
# Install dependencies
pnpm install

# Build the project
pnpm run build

# Run tests
pnpm test           # Watch mode
pnpm run test:ci    # Single run for CI

# Code quality
pnpm run lint       # Check for issues
pnpm run lint:fix   # Auto-fix issues
pnpm run format     # Format with Prettier
pnpm run typecheck  # Type check without emitting

# Run the MCP server
pnpm run serve

# Update model for a Swift project
pnpm exec swift-ddd update
```

## Architecture

### System Components

1. **MCP Server** (`src/server.ts`)
   - Exposes tools to query the structural model
   - Tools: `list_aggregates`, `describe_aggregate`, `query_dependencies`, `get_model_stats`
   - Uses stdio transport for Claude Code integration

2. **Documentation Agent** (`src/agent/`)
   - Analyzes Swift files and maintains the domain model
   - Can run on-demand or via git hooks
   - Compares models and reports diffs

3. **Swift Analyzer** (`src/analyzer/`)
   - Pattern detection for Swift/iOS code
   - Identifies: Views, ViewModels, Services, Models
   - Extracts structural information (@State, @Published, protocols, etc.)

4. **Model Storage** (`src/model/`)
   - JSON-based storage in `.swift-ddd/model.json` within target projects
   - Type-safe domain model (ProjectModel, Aggregates)

### Domain Model Types

- **Aggregate**: Base type with name, files, dependencies, metadata
- **ScreenAggregate**: View + ViewModel + optional Coordinator + state
- **ServiceAggregate**: Protocol + implementation + methods
- **ModelAggregate**: Data models with properties and relationships
- **ProjectModel**: Container for all aggregates + metadata

### Aggregate Boundaries

The analyzer groups related files into aggregates:
- `GameView.swift` + `GameViewModel.swift` → `ScreenAggregate` named "Game"
- `AudioService.swift` + `AudioServiceProtocol.swift` → `ServiceAggregate` named "Audio"

Dependencies are inferred from imports and property types.

## TypeScript Standards

- **No `any` types** - Use explicit types or proper generics
- **Explicit return types** - All functions must declare return types
- **Async/await** - Properly typed Promises with await
- **ESLint rules enforced:**
  - `@typescript-eslint/explicit-function-return-type`: warn
  - `@typescript-eslint/no-unused-vars`: error (except `_` prefix)
  - All prettier rules are errors

## Swift Pattern Detection

The analyzer recognizes these patterns:

### Views
- Looks for `: View` conformance
- Extracts `@State`, `@StateObject`, `@ObservedObject` properties
- Identifies SwiftUI imports

### ViewModels
- Detects `ObservableObject` conformance or `@Observable` macro
- Extracts `@Published` properties
- Maps to associated View files

### Services
- Identifies protocol definitions
- Matches protocol + implementation pairs
- Extracts method signatures

### Models
- Detects structs/classes with `Codable` conformance
- Extracts properties and relationships

## Testing with Vitest

- Test files in `tests/` directory
- Use `describe`, `it`, `expect` syntax
- Create sample Swift content as string fixtures
- Test both happy paths and edge cases (malformed Swift, empty files)

## MCP Integration

Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "swift-ddd": {
      "command": "node",
      "args": ["/absolute/path/to/swift-ddd-mcp/dist/cli.js", "serve"]
    }
  }
}
```

## Git Hook Integration

Install post-commit hook to auto-update the model:

```bash
cp hooks/post-commit .git/hooks/
chmod +x .git/hooks/post-commit
```

The hook runs `pnpm exec swift-ddd update` after each commit.

## Implementation Phases

The project is designed to be built in phases (see plan.md for details):

1. **Phase 1:** Project foundation, model types, JSON storage
2. **Phase 2:** Swift file analyzer with pattern detection
3. **Phase 3:** MCP server with query tools
4. **Phase 4:** Documentation agent for model updates
5. **Phase 5:** Integration testing with real Swift project
6. **Phase 6:** Refinements based on usage

Current implementation status should be checked by examining which files exist in `src/`.
