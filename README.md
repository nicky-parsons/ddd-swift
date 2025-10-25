# Swift DDD MCP

Domain-Driven Design Model Context Protocol server for Swift/iOS projects.

This MCP server analyzes Swift/iOS codebases and builds a structural domain model based on DDD concepts (Aggregates, Commands, Events). Instead of treating code as unstructured text, it models Swift/iOS patterns precisely (MVVM, protocol-oriented design) to help AI assistants understand your codebase without reading every file.

## 📚 Documentation

- **[USAGE.md](USAGE.md)** - Complete guide for setting up Xcode projects with Claude Code
- **[README.md](README.md)** (this file) - Technical reference and API documentation
- **[plan.md](plan.md)** - Implementation phases and architecture decisions

## Quick Links

- [Setting up a new Xcode project](USAGE.md#setting-up-your-xcode-project)
- [Recommended Swift patterns](USAGE.md#recommended-swiftios-patterns)
- [Configuring Claude Code](USAGE.md#configuring-claude-code)
- [Working with Claude](USAGE.md#working-with-claude)

## Requirements

- Node.js >= 22.20.0
- pnpm package manager

## Installation

```bash
# Clone or navigate to the project directory
cd swift-ddd-mcp

# Install dependencies
pnpm install

# Build the project
pnpm run build

# Link globally (optional)
pnpm link --global
```

## Usage

### 1. Analyze a Swift Project

Scan your Swift project and generate the domain model:

```bash
# From within your Swift project directory
swift-ddd analyze

# Or specify a path
swift-ddd analyze /path/to/swift/project
```

This will:
- Scan all `.swift` files recursively
- Detect Views, ViewModels, Services, and Models
- Group related files into Aggregates
- Save the model to `.swift-ddd/model.json`

### 2. Start the MCP Server

```bash
swift-ddd serve
```

The server runs on stdio and exposes 4 tools for querying the model.

### 3. Configure Claude Code

Add to your `claude_desktop_config.json`:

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

Or if installed globally:

```json
{
  "mcpServers": {
    "swift-ddd": {
      "command": "swift-ddd",
      "args": ["serve"]
    }
  }
}
```

## MCP Tools

The server exposes 4 tools for Claude to query your Swift project structure:

### `list_aggregates`

List all aggregates, optionally filtered by type.

**Input:**
```json
{
  "type": "Screen" | "Service" | "Model"  // optional
}
```

**Example:**
```json
{
  "type": "Screen"
}
```

**Output:**
```json
[
  { "type": "Screen", "name": "Game" },
  { "type": "Screen", "name": "Settings" }
]
```

### `describe_aggregate`

Get detailed information about a specific aggregate.

**Input:**
```json
{
  "type": "Screen" | "Service" | "Model",
  "name": "string"
}
```

**Example:**
```json
{
  "type": "Screen",
  "name": "Game"
}
```

**Output:**
```json
{
  "type": "Screen",
  "name": "Game",
  "files": [
    "GameView.swift",
    "GameViewModel.swift"
  ],
  "dependencies": ["AudioService"],
  "view": "GameView.swift",
  "viewModel": "GameViewModel.swift",
  "state": [
    {
      "name": "score",
      "type": "Int",
      "propertyWrapper": "@Published"
    }
  ]
}
```

### `query_dependencies`

Find what an aggregate depends on and what depends on it.

**Input:**
```json
{
  "aggregateName": "string"
}
```

**Example:**
```json
{
  "aggregateName": "Game"
}
```

**Output:**
```json
{
  "aggregate": "Game",
  "dependsOn": ["AudioService"],
  "dependedOnBy": ["Results"]
}
```

### `get_model_stats`

Get overview statistics about the project.

**Input:** (none)

**Output:**
```json
{
  "totalAggregates": 7,
  "aggregatesByType": {
    "Screen": 3,
    "Service": 2,
    "Model": 2
  },
  "totalFiles": 14,
  "lastUpdated": "2024-01-01T00:00:00.000Z",
  "projectPath": "/path/to/project"
}
```

## How It Works

### Pattern Detection

The analyzer identifies Swift/iOS patterns using AST-like regex matching:

- **Views:** `struct X: View` with SwiftUI imports and `body` property
- **ViewModels:** `class X: ObservableObject` or `@Observable` macro
- **Services:** Protocol/class with "Service" in the name
- **Models:** Structs/classes conforming to `Codable`

### Aggregate Building

Related files are grouped into aggregates:

- `GameView.swift` + `GameViewModel.swift` → **ScreenAggregate** "Game"
- `AudioService.swift` + `AudioServiceProtocol.swift` → **ServiceAggregate** "Audio"
- `User.swift` → **ModelAggregate** "User"

Dependencies are inferred from:
- Import statements
- Property types (e.g., `let audioService: AudioServiceProtocol`)

### Model Storage

The model is stored in `.swift-ddd/model.json` at your project root. This file should be added to `.gitignore` as it's generated from your code.

## Development

```bash
# Install dependencies
pnpm install

# Run tests
pnpm test

# Run tests once (CI mode)
pnpm test:ci

# Lint code
pnpm run lint

# Auto-fix linting issues
pnpm run lint:fix

# Format code
pnpm run format

# Type check
pnpm run typecheck

# Build
pnpm run build
```

## Example Usage with Claude

**You:** "List all screens in my project"

**Claude:** *Uses `list_aggregates` with `type: "Screen"`*

**You:** "Show me how the Game screen is structured"

**Claude:** *Uses `describe_aggregate` for Screen "Game", sees it has GameView and GameViewModel, along with state properties*

**You:** "What services does the Game screen use?"

**Claude:** *Checks the dependencies from `describe_aggregate`, finds AudioService*

**You:** "What other screens depend on the Game screen?"

**Claude:** *Uses `query_dependencies` for "Game", finds Results screen depends on it*

## Project Structure

```
swift-ddd-mcp/
├── src/
│   ├── model/
│   │   ├── types.ts       # Domain model type definitions
│   │   └── storage.ts     # JSON persistence layer
│   ├── analyzer/
│   │   ├── swift-parser.ts        # Pattern detection & file analysis
│   │   ├── project-scanner.ts     # Recursive file scanning
│   │   └── aggregate-builder.ts   # Aggregate construction
│   ├── server.ts          # MCP server with 4 tools
│   ├── cli.ts             # CLI commands (analyze, serve)
│   └── index.ts           # Main entry point
├── tests/
│   ├── model.test.ts      # Model storage tests
│   ├── analyzer.test.ts   # Pattern detection & aggregate tests
│   └── server.test.ts     # Integration tests
├── examples/
│   └── sample-ios-project/
│       └── .swift-ddd/
│           └── model.json # Example model
└── dist/                  # Compiled JavaScript
```

## License

ISC
