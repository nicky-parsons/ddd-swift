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
pnpm exec ddd-swift update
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
   - JSON-based storage in `.ddd/model.json` within target projects
   - Type-safe domain model (ProjectModel, Aggregates)

### Domain Model Types

The system supports **20+ specialized aggregate types** covering the full Swift/iOS ecosystem:

**MVVM Core:**
- **ViewAggregate**: Top-level screens/pages (navigation destinations)
- **ViewModelAggregate**: ObservableObject classes managing state
- **ComponentAggregate**: Reusable UI components (building blocks)
- **ModelAggregate**: Data models (Codable, Identifiable)

**Architecture Patterns:**
- **ProtocolAggregate**: Protocol definitions
- **ServiceAggregate**: Business logic services
- **RepositoryAggregate**: Data access layer (Core Data, Network, Cache)
- **ManagerAggregate**: Resource/state managers
- **CoordinatorAggregate**: Navigation/flow control
- **ProviderAggregate**: Dependency providers
- **FactoryAggregate**: Object factories
- **AdapterAggregate**: Third-party library wrappers

**Infrastructure:**
- **ExtensionAggregate**: Swift extensions
- **UtilityAggregate**: Helper functions and constants
- **ModifierAggregate**: SwiftUI view modifiers
- **StyleAggregate**: ButtonStyle, TextFieldStyle, etc.

**Testing:**
- **TestAggregate**: Unit tests, UI tests
- **MockAggregate**: Mock objects for testing

**Deprecated (backwards compatibility):**
- **ScreenAggregate**: Legacy grouped View + ViewModel (use ViewAggregate instead)

**ProjectModel**: Container for all aggregates + metadata

### Aggregate Boundaries

**Current Behavior (File-Based):**
Each Swift file becomes its own aggregate:
- `GameView.swift` → `ViewAggregate` named "GameView"
- `GameViewModel.swift` → `ViewModelAggregate` named "GameViewModel"
- `ButtonComponent.swift` → `ComponentAggregate` named "ButtonComponent"

This approach properly models the reality that:
- 10 small Component "Views" can compose into 1 actual screen View
- ViewModels can be shared across multiple Views
- Relationships are tracked via dependencies

**Legacy Behavior (Optional):**
Use `buildAggregatesWithGrouping()` to group related files:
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

## AI-Powered Classification

The analyzer uses the **Claude Agent SDK** to intelligently classify files. This leverages the user's existing **Claude Code subscription** - no API keys needed!

**Benefits:**
- Accurately distinguishes between Views (screens) and Components (reusable UI pieces)
- Handles edge cases and ambiguous file types
- Detects all 20+ Swift/iOS patterns (Protocol, Factory, Adapter, etc.)

**Usage:**
```bash
# Analyze project (AI classification is automatic)
ddd-swift analyze

# Or specify a path
ddd-swift analyze /path/to/project
```

**How it works:**
- Uses `query()` from `@anthropic-ai/claude-agent-sdk`
- Processes files in batches of 5 for efficiency
- No API key configuration required (uses Claude Code subscription)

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
    "ddd-swift": {
      "command": "node",
      "args": ["/absolute/path/to/ddd-swift/dist/cli.js", "serve"]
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

The hook runs `pnpm exec ddd-swift update` after each commit.

## Implementation Phases

The project is designed to be built in phases (see plan.md for details):

1. **Phase 1:** Project foundation, model types, JSON storage
2. **Phase 2:** Swift file analyzer with pattern detection
3. **Phase 3:** MCP server with query tools
4. **Phase 4:** Documentation agent for model updates
5. **Phase 5:** Integration testing with real Swift project
6. **Phase 6:** Refinements based on usage

Current implementation status should be checked by examining which files exist in `src/`.
