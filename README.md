# DDD Swift

Domain-Driven Design Model Context Protocol server for Swift/iOS projects.

This MCP server analyzes Swift/iOS codebases and builds a structural domain model based on DDD concepts (Aggregates, Commands, Events). Instead of treating code as unstructured text, it models Swift/iOS patterns precisely (MVVM, protocol-oriented design) to help AI assistants understand your codebase without reading every file.

## Why DDD Swift?

**Traditional approach:**
- AI reads hundreds of files to understand your codebase
- Slow, expensive, and misses architectural patterns
- No understanding of relationships between components

**DDD Swift approach:**
- Analyzes Swift patterns (MVVM, protocols, SwiftUI)
- Groups related files into domain aggregates
- Maps dependencies automatically
- Provides structured queries via MCP tools
- Fast, efficient, architecturally-aware

## Quick Start

### 1. Initialize Your Xcode Project

```bash
# Navigate to your Xcode project
cd /path/to/YourApp

# Initialize DDD Swift (sets up .claude/, .gitignore, git hooks, and generates model)
npx ddd-swift init
```

This single command:
- Creates `.claude/CLAUDE.md` with project-specific instructions for Claude
- Adds `.ddd/` to `.gitignore`
- Optionally installs git hook for automatic model updates
- Generates the initial domain model

### 2. Configure Claude Code

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "ddd-swift": {
      "command": "npx",
      "args": ["ddd-swift", "serve"]
    }
  }
}
```

**macOS location:** `~/Library/Application Support/Claude/claude_desktop_config.json`

**Restart Claude Code**, then verify the tools are available by asking:
> What MCP tools do you have available?

### 3. Update Model After Code Changes

```bash
# After making changes to your Swift code
npx ddd-swift analyze
```

**Note:** If you installed the git hook during init, this happens automatically on every commit!

## Documentation

- **[USAGE.md](USAGE.md)** - Complete setup guide, Swift patterns, best practices, and troubleshooting
- **[CONTRIBUTE.md](CONTRIBUTE.md)** - Developer guide for contributing to ddd-swift
- **[plan.md](plan.md)** - Implementation phases and architecture decisions

## MCP Tools Reference

DDD Swift exposes 4 tools for querying your Swift project structure:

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

The model is stored in `.ddd/model.json` at your project root. Add to `.gitignore` as it's generated from code (though you may want to commit it for team collaboration).

## Example Usage with Claude

**You:** "List all screens in my project"

**Claude:** *Uses `list_aggregates` with `type: "Screen"`*

**You:** "Show me how the Game screen is structured"

**Claude:** *Uses `describe_aggregate` for Screen "Game", sees it has GameView and GameViewModel, along with state properties*

**You:** "What services does the Game screen use?"

**Claude:** *Checks the dependencies from `describe_aggregate`, finds AudioService*

**You:** "What other screens depend on the Game screen?"

**Claude:** *Uses `query_dependencies` for "Game", finds Results screen depends on it*

## Requirements

- Node.js >= 22.20.0 (npx comes with Node.js)
- Swift/iOS project using SwiftUI (recommended patterns in [USAGE.md](USAGE.md))

## CLI Commands

```bash
# Initialize a new Xcode project (interactive setup)
npx ddd-swift init [path]

# Analyze Swift project and update model
npx ddd-swift analyze [path]

# Start MCP server (for Claude Code)
npx ddd-swift serve

# Show help
npx ddd-swift help
```

**Note:** You can use `npx` to run without installing, or install globally with `npm install -g ddd-swift` and use `ddd-swift` directly.

## Project Structure

```
ddd-swift/
├── src/
│   ├── model/
│   │   ├── types.ts       # Domain model type definitions
│   │   └── storage.ts     # JSON persistence layer
│   ├── analyzer/
│   │   ├── swift-parser.ts        # Pattern detection & file analysis
│   │   ├── project-scanner.ts     # Recursive file scanning
│   │   └── aggregate-builder.ts   # Aggregate construction
│   ├── agent/
│   │   └── update-model.ts        # Model update orchestration
│   ├── server.ts          # MCP server with 4 tools
│   ├── cli.ts             # CLI commands (analyze, serve)
│   └── index.ts           # Main entry point
├── tests/
│   ├── model.test.ts      # Model storage tests
│   ├── analyzer.test.ts   # Pattern detection & aggregate tests
│   └── server.test.ts     # Integration tests
├── hooks/
│   └── post-commit        # Git hook for auto-updates
├── templates/
│   └── CLAUDE.md          # Template for Xcode projects
└── dist/                  # Compiled JavaScript
```

## Contributing

See [CONTRIBUTE.md](CONTRIBUTE.md) for development setup, architecture details, testing guidelines, and how to contribute.

## License

MIT

## Links

- **GitHub:** [https://github.com/nicky-parsons/ddd-swift](https://github.com/nicky-parsons/ddd-swift)
- **Issues:** [https://github.com/nicky-parsons/ddd-swift/issues](https://github.com/nicky-parsons/ddd-swift/issues)
- **npm:** ddd-swift (coming soon)
