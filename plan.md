# Swift DDD MCP - Implementation Prompts

## Overview

We're building a Domain-Driven Design (DDD) Model Context Protocol (MCP) server for Swift/iOS projects. Instead of using generic "memory" systems that treat code like natural language, this system models the codebase structurally using DDD concepts (Aggregates, Commands, Events) specific to Swift/iOS architecture patterns.

**Core Insight:** Code is structured and self-describing. Swift/iOS has prescriptive patterns (MVVM, protocol-oriented design). We can model these patterns precisely rather than fuzzing them through AI-extracted "observations."

**The System:**

- MCP Server: Exposes tools to query the structural model
- Documentation Agent: Analyzes Swift files and maintains the model
- Model Storage: JSON files representing aggregates (Screens, Services, Models)
- Git Hooks: Keep model updated as code changes

**Tech Stack:**

- TypeScript (strict mode)
- Node.js v22.20.0 or better
- pnpm for package management
- ESLint + Prettier for code quality
- Vitest for testing

---

## Phase 1: Project Foundation & Model Types

**Context:** You're starting a new TypeScript project to build an MCP server for Swift projects.

**What We're Building This Phase:**

- Project structure with TypeScript
- Type definitions for our domain model
- JSON storage layer for reading/writing model files
- Basic test to verify model persistence

**Task:**

Create a new TypeScript project called `swift-ddd-mcp` with the following structure:

```
swift-ddd-mcp/
  src/
    model/
      types.ts       # Domain model types
      storage.ts     # JSON read/write
    index.ts         # Placeholder entry point
  tests/
    model.test.ts    # Basic storage tests
  .nvmrc             # Node version
  .eslintrc.json     # ESLint config
  .prettierrc        # Prettier config
  package.json
  tsconfig.json
```

**Requirements:**

1. **Initialize project with pnpm:**

```bash
   mkdir swift-ddd-mcp && cd swift-ddd-mcp
   pnpm init
   echo "22.20.0" > .nvmrc
```

2. **Install dependencies:**

```bash
   pnpm add @modelcontextprotocol/sdk
   pnpm add -D typescript @types/node vitest
   pnpm add -D eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin
   pnpm add -D prettier eslint-config-prettier eslint-plugin-prettier
```

3. **Configure TypeScript (`tsconfig.json`):**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

4. **Configure ESLint (`.eslintrc.json`):**

```json
{
  "parser": "@typescript-eslint/parser",
  "parserOptions": {
    "ecmaVersion": 2022,
    "sourceType": "module",
    "project": "./tsconfig.json"
  },
  "plugins": ["@typescript-eslint", "prettier"],
  "extends": [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "plugin:@typescript-eslint/recommended-requiring-type-checking",
    "prettier"
  ],
  "rules": {
    "prettier/prettier": "error",
    "@typescript-eslint/explicit-function-return-type": "warn",
    "@typescript-eslint/no-unused-vars": [
      "error",
      { "argsIgnorePattern": "^_" }
    ]
  }
}
```

5. **Configure Prettier (`.prettierrc`):**

```json
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2
}
```

6. **Configure Vitest (`vitest.config.ts`):**

```typescript
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
  },
});
```

7. **Update package.json scripts:**

```json
{
  "scripts": {
    "build": "tsc",
    "test": "vitest",
    "test:ci": "vitest run",
    "lint": "eslint src/**/*.ts tests/**/*.ts",
    "lint:fix": "eslint src/**/*.ts tests/**/*.ts --fix",
    "format": "prettier --write \"src/**/*.ts\" \"tests/**/*.ts\"",
    "typecheck": "tsc --noEmit"
  },
  "engines": {
    "node": ">=22.20.0"
  }
}
```

8. **Define domain model types in `src/model/types.ts`:**

   - Base `Aggregate` interface with: type, name, files[], dependencies[], metadata
   - `ScreenAggregate`: extends Aggregate, adds view, viewModel, coordinator, state[]
   - `ServiceAggregate`: extends Aggregate, adds protocol, implementation, methods[]
   - `ModelAggregate`: extends Aggregate, adds properties, relationships
   - `ProjectModel`: contains aggregates[], lastUpdated, projectPath

9. **Implement storage in `src/model/storage.ts`:**

   - `loadModel(projectPath: string): ProjectModel | null`
   - `saveModel(projectPath: string, model: ProjectModel): void`
   - Store model in `{projectPath}/.swift-ddd/model.json`
   - Create directory if it doesn't exist
   - Use proper TypeScript types (no `any`)

10. **Write tests in `tests/model.test.ts`:**
    - Test saving and loading a model
    - Test model persistence across save/load cycles
    - Test handling non-existent model (returns null)
    - Use Vitest's `describe`, `it`, `expect` syntax

**Acceptance Criteria:**

- [ ] `node --version` shows >= 22.20.0
- [ ] `pnpm test` passes all tests
- [ ] `pnpm run lint` passes with no errors
- [ ] `pnpm run format` formats code consistently
- [ ] `pnpm run typecheck` passes with strict TypeScript
- [ ] Can create a model with sample Screen and Service aggregates
- [ ] Model persists to `.swift-ddd/model.json`
- [ ] Model can be loaded back with same data
- [ ] All code follows ESLint and Prettier rules

---

## Phase 2: Swift File Analyzer

**Context:** We're building a Swift DDD MCP server. Phase 1 completed model types and JSON storage.

**What We've Built:**

- Domain model types (Aggregate, ScreenAggregate, ServiceAggregate, etc.)
- JSON storage layer that reads/writes to `.swift-ddd/model.json`
- TypeScript with strict mode, ESLint, and Prettier configured
- Vitest test suite

**What We're Building This Phase:**

- Swift file pattern detection (identify Views, ViewModels, Services)
- File content analysis to extract structural information
- Logic to map Swift files to aggregates

**Task:**

Create a Swift file analyzer that can detect and parse common Swift/iOS patterns.

**Requirements:**

1. **Create `src/analyzer/swift-parser.ts`:**

   - `analyzeSwiftFile(path: string): FileAnalysis | null`
   - Detect file types: View, ViewModel, Service, Model
   - Extract key information:
     - For Views: @State properties, view name, imports
     - For ViewModels: @Published properties, class name, ObservableObject/Observable
     - For Services: protocol name, method signatures
     - For Models: struct/class name, properties, Codable conformance
   - Use proper TypeScript return types (no `any`)

2. **Create pattern detection functions:**

   - `isView(content: string): boolean` - looks for `: View` and SwiftUI patterns
   - `isViewModel(content: string): boolean` - looks for ObservableObject/@Observable
   - `isService(content: string): boolean` - looks for protocol definitions or service patterns
   - `isModel(content: string): boolean` - looks for Codable structs/classes
   - Use regex with proper TypeScript typing

3. **Create `src/analyzer/project-scanner.ts`:**

   - `scanProject(projectPath: string): Promise<FileAnalysis[]>`
   - Recursively find all `.swift` files
   - Analyze each file
   - Return array of analysis results
   - Handle errors gracefully (skip unparseable files)

4. **Create `src/analyzer/aggregate-builder.ts`:**

   - `buildAggregates(analyses: FileAnalysis[]): Aggregate[]`
   - Group related files into aggregates:
     - `GameView.swift` + `GameViewModel.swift` → `ScreenAggregate` named "Game"
     - `AudioService.swift` + `AudioServiceProtocol.swift` → `ServiceAggregate` named "Audio"
   - Infer dependencies from imports and property types
   - Return strongly typed Aggregate arrays

5. **Write tests in `tests/analyzer.test.ts`:**
   - Create sample Swift file content strings as test fixtures
   - Test pattern detection for each file type
   - Test aggregate building from multiple files
   - Test edge cases (empty files, malformed Swift)
   - Use Vitest's describe/it blocks

**Acceptance Criteria:**

- [ ] `pnpm test` passes all analyzer tests
- [ ] `pnpm run lint` passes with no errors
- [ ] Can detect SwiftUI Views correctly
- [ ] Can detect ViewModels (both ObservableObject and @Observable)
- [ ] Can detect Service protocols and implementations
- [ ] Can extract @Published properties from ViewModels
- [ ] Can extract @State properties from Views
- [ ] Can group View + ViewModel into Screen aggregate
- [ ] All functions have explicit TypeScript return types
- [ ] Error handling for invalid Swift files

**Sample Swift Content for Testing:**

```swift
// View
import SwiftUI

struct GameView: View {
    @StateObject private var viewModel: GameViewModel
    @State private var isPlaying = false

    var body: some View {
        Text("Game")
    }
}

// ViewModel
import Foundation

class GameViewModel: ObservableObject {
    @Published var score: Int = 0
    @Published var currentWord: String = ""

    private let audioService: AudioServiceProtocol
}

// Service
protocol AudioServiceProtocol {
    func play(sound: String)
    func stop()
}

class AudioService: AudioServiceProtocol {
    func play(sound: String) {}
    func stop() {}
}
```

---

## Phase 3: MCP Server

**Context:** We're building a Swift DDD MCP server. Previous phases completed model storage and Swift file analysis.

**What We've Built:**

- Domain model types and JSON storage (Phase 1)
- Swift file analyzer that detects patterns and builds aggregates (Phase 2)
- TypeScript project with ESLint, Prettier, Vitest

**What We're Building This Phase:**

- MCP server that exposes tools to query the model
- Tools for listing aggregates, describing them, and querying dependencies
- Server configuration for Claude Code integration

**Task:**

Build an MCP server with tools that read from the Swift DDD model.

**Requirements:**

1. **Create `src/server.ts`:**

   - Initialize MCP server using `@modelcontextprotocol/sdk`
   - Load model from current working directory
   - Implement 4 core tools (see below)
   - Use stdio transport for Claude Code integration
   - Proper TypeScript types for all MCP tool handlers

2. **Implement MCP Tools:**

   **Tool 1: `list_aggregates`**

   - Input: `type?: 'Screen' | 'Service' | 'Model'` (optional filter)
   - Output: Array of aggregate names with their types
   - Example: `[{ type: 'Screen', name: 'Game' }, { type: 'Service', name: 'Audio' }]`

   **Tool 2: `describe_aggregate`**

   - Input: `type: string, name: string`
   - Output: Full aggregate details (files, dependencies, metadata)
   - Include all structural information (view/viewModel for Screens, methods for Services)

   **Tool 3: `query_dependencies`**

   - Input: `aggregateName: string`
   - Output: What this aggregate depends on AND what depends on it
   - Example: `{ dependsOn: ['AudioService'], dependedOnBy: ['ResultsScreen'] }`

   **Tool 4: `get_model_stats`**

   - Input: none
   - Output: Overview stats (total aggregates by type, last updated, file count)

3. **Create `src/cli.ts`:**

   - Command: `analyze` - scan project and update model
   - Command: `serve` - start MCP server
   - Use proper TypeScript types
   - Handle command-line arguments with type safety

4. **Update `package.json`:**

   - Add bin entry: `"swift-ddd": "./dist/cli.js"`
   - Add build script to compile TypeScript
   - Ensure shebang in compiled CLI: `#!/usr/bin/env node`

5. **Create example model for testing:**
   - `examples/sample-ios-project/.swift-ddd/model.json`
   - Include 2-3 Screen aggregates, 2 Service aggregates
   - Properly typed JSON matching ProjectModel

**Acceptance Criteria:**

- [ ] `pnpm run build` compiles successfully
- [ ] `pnpm run lint` passes
- [ ] `pnpm run typecheck` passes with strict mode
- [ ] `pnpm run serve` starts MCP server
- [ ] Server responds to `list_aggregates` tool
- [ ] Server responds to `describe_aggregate` tool
- [ ] Server responds to `query_dependencies` tool
- [ ] Server handles missing model gracefully (returns typed error)
- [ ] All MCP tool handlers have explicit types
- [ ] Can manually test with MCP inspector

**Claude Code Integration Config:**

Create example config for `claude_desktop_config.json`:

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

---

## Phase 4: Documentation Agent

**Context:** We're building a Swift DDD MCP server. Previous phases completed model storage, analyzer, and MCP server.

**What We've Built:**

- Domain model types and JSON storage (Phase 1)
- Swift file analyzer with pattern detection (Phase 2)
- MCP server with 4 tools for querying the model (Phase 3)
- TypeScript with strict mode, ESLint, Prettier, Vitest

**What We're Building This Phase:**

- Standalone documentation agent script
- Watches Swift files or runs on-demand
- Updates the model when code changes
- Can be invoked manually or via git hook

**Task:**

Create a documentation agent that keeps the Swift DDD model up-to-date.

**Requirements:**

1. **Create `src/agent/update-model.ts`:**

   - Main function: `updateModel(projectPath: string): Promise<void>`
   - Scan all Swift files using analyzer from Phase 2
   - Build aggregates from analysis results
   - Compare with existing model (if present)
   - Update model JSON with changes
   - Log what changed (new aggregates, modified, removed)
   - Use async/await with proper TypeScript types

2. **Create `src/agent/diff.ts`:**

   - `diffModels(old: ProjectModel, new: ProjectModel): ModelDiff`
   - Return what changed: added, modified, removed aggregates
   - Include file-level changes for each aggregate
   - Strongly typed ModelDiff interface

3. **Update `src/cli.ts`:**

   - Add `update` command that runs the documentation agent
   - Add `--watch` flag for continuous watching (optional for now)
   - Output summary of changes after update
   - Type-safe command handlers

4. **Create git hook script in `hooks/post-commit`:**

```bash
   #!/bin/bash
   # Run swift-ddd update after each commit
   pnpm exec swift-ddd update
```

5. **Add logging:**
   - Create `src/utils/logger.ts` for consistent output
   - Log levels: info, warn, error
   - Show what files were analyzed
   - Show what aggregates changed
   - Type-safe logger interface

**Acceptance Criteria:**

- [ ] `pnpm exec swift-ddd update` scans project and updates model
- [ ] `pnpm test` passes all tests including agent tests
- [ ] `pnpm run lint` passes
- [ ] Running update twice with no changes shows "No changes"
- [ ] Adding a new Swift file and running update adds it to model
- [ ] Modifying a Swift file and running update reflects changes
- [ ] Removing a Swift file and running update removes from model
- [ ] Clear console output showing what changed
- [ ] Git hook script provided (ready to install)
- [ ] All async operations properly typed and awaited

**Test Workflow:**

1. Create a test iOS project structure with sample Swift files
2. Run `pnpm exec swift-ddd update` to generate initial model
3. Add a new `SettingsView.swift` file
4. Run update again - should detect new Screen aggregate
5. Modify `GameViewModel.swift` to add a new @Published property
6. Run update again - should show modified aggregate
7. Verify model JSON reflects all changes

---

## Phase 5: Integration & Testing with LearnTunes

**Context:** We're building a Swift DDD MCP server. All core components are complete.

**What We've Built:**

- Domain model types and JSON storage (Phase 1)
- Swift file analyzer with pattern detection (Phase 2)
- MCP server with query tools (Phase 3)
- Documentation agent that updates model (Phase 4)
- Full TypeScript toolchain with pnpm, ESLint, Prettier, Vitest

**What We're Building This Phase:**

- Integration with real LearnTunes codebase
- Testing the full workflow
- Documentation and examples
- Refinements based on real usage

**Task:**

Integrate swift-ddd-mcp with the LearnTunes iOS project and test the complete workflow.

**Requirements:**

1. **Install in LearnTunes:**

   - Build the project: `pnpm run build`
   - Link globally: `pnpm link --global`
   - Navigate to LearnTunes project directory
   - Run: `swift-ddd update` to generate initial model
   - Verify `.swift-ddd/model.json` is created correctly
   - Verify it passes TypeScript validation

2. **Configure Claude Code:**

   - Add swift-ddd to Claude Code's MCP config
   - Restart Claude Code
   - Verify tools are available via `/mcp list`

3. **Test Query Workflow:**

   - Start new Claude Code session in LearnTunes
   - Ask Claude to list all screens using `list_aggregates`
   - Ask Claude to describe the SpellingGame screen
   - Ask Claude what services the Game screen depends on
   - Verify responses are accurate based on actual code

4. **Test Update Workflow:**

   - Make a change to LearnTunes code (add a new View)
   - Run `swift-ddd update`
   - Ask Claude to list aggregates again
   - Verify new Screen appears

5. **Install Git Hook:**

   - Copy `hooks/post-commit` to `.git/hooks/` in LearnTunes
   - Make it executable: `chmod +x .git/hooks/post-commit`
   - Make a commit
   - Verify model auto-updates

6. **Code Quality Check:**

   - Run `pnpm run lint` - should pass
   - Run `pnpm run typecheck` - should pass
   - Run `pnpm test` - all tests pass
   - Run `pnpm run format` - verify consistent formatting

7. **Document findings in `TESTING.md`:**

   - What worked well?
   - What did Claude Code hallucinate without the model vs with it?
   - How many files did Claude need to read?
   - Were the aggregate boundaries correct?
   - What patterns did the analyzer miss?
   - What improvements are needed?

8. **Create comprehensive README:**
   - Installation instructions (including Node/pnpm requirements)
   - Quick start guide
   - Tool usage examples
   - Configuration options
   - Development setup (ESLint, Prettier, Vitest)
   - Troubleshooting section

**Acceptance Criteria:**

- [ ] Model generated for LearnTunes without errors
- [ ] All LearnTunes screens detected correctly
- [ ] All services identified correctly
- [ ] Claude Code can query the model via MCP tools
- [ ] Git hook auto-updates model on commit
- [ ] Documentation explains how to use the system
- [ ] Findings documented with specific examples
- [ ] All code quality checks pass (`lint`, `typecheck`, `test`, `format`)
- [ ] README includes Node >=22.20.0 and pnpm requirements

**Comparison Test:**

Start two separate Claude Code sessions:

**Session A (without swift-ddd):**

- Ask: "Show me how the spelling game screen is structured"
- Count: How many files does Claude read?
- Note: Any hallucinations about structure?

**Session B (with swift-ddd):**

- Ask: "Show me how the spelling game screen is structured"
- Claude should query: `describe_aggregate type=Screen name=SpellingGame`
- Count: How many files does Claude read after getting model info?
- Note: Any hallucinations?

Document the differences - this proves the value (or not) of the approach.

---

## Phase 6: Refinements & Polish (Optional)

**Context:** Core system is working with LearnTunes. This phase is for improvements based on real usage.

**What We've Built:**

- Complete swift-ddd-mcp system integrated with LearnTunes
- Testing results and comparison data
- Production-quality TypeScript codebase with full tooling

**Potential Improvements:**

1. **Enhanced Pattern Detection:**

   - Better handling of SwiftUI modifiers
   - Detect Coordinators/Routers
   - Identify Environment objects
   - Detect @StateObject vs @ObservedObject patterns

2. **Dependency Graph:**

   - Visual representation of aggregate dependencies
   - Detect circular dependencies
   - Show impact radius for changes

3. **Validation:**

   - Check Swift best practices (ViewModel shouldn't import SwiftUI)
   - Enforce MVVM boundaries
   - Warn about missing patterns (Screen without ViewModel)

4. **Smart Updates:**

   - Only re-analyze changed files (git diff)
   - Incremental model updates
   - Detect renames and moves

5. **Additional Tools:**

   - `find_usage` - where is this aggregate used?
   - `suggest_refactor` - based on pattern violations
   - `show_history` - how has this aggregate evolved? (requires storing history)

6. **Code Quality:**
   - Add more Vitest tests for edge cases
   - Increase test coverage
   - Add integration tests
   - Performance benchmarking

**All improvements must maintain:**

- [ ] TypeScript strict mode compliance
- [ ] ESLint and Prettier rules
- [ ] Vitest test coverage
- [ ] pnpm compatibility

**Choose improvements based on actual pain points discovered in Phase 5.**

---

## Success Metrics

After completing all phases, evaluate:

1. **Hallucination Reduction:** Did Claude make fewer structural mistakes with the model?
2. **Context Efficiency:** Did Claude read fewer files to understand structure?
3. **Pattern Compliance:** Did the model help enforce Swift best practices?
4. **Time Savings:** Was it faster to work with the model vs without?
5. **Model Accuracy:** How often was the model wrong vs the code?
6. **Code Quality:** Does the codebase maintain high standards (lint, types, tests)?

If the metrics show significant improvement, the DDD approach validates the thesis that **structured modeling beats fuzzy memory for code understanding**.
