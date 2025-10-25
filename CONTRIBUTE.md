# Contributing to DDD Swift

Thank you for your interest in contributing to DDD Swift! This guide will help you set up your development environment and understand the project architecture.

## Table of Contents

1. [Development Setup](#development-setup)
2. [Project Architecture](#project-architecture)
3. [Code Standards](#code-standards)
4. [Testing](#testing)
5. [Making Changes](#making-changes)
6. [Submitting a Pull Request](#submitting-a-pull-request)

---

## Development Setup

### Prerequisites

- **Node.js:** >= 22.20.0 (see `.nvmrc`)
- **pnpm:** Latest version
- **Git:** For version control

### Installation

```bash
# Clone the repository
git clone https://github.com/nicky-parsons/ddd-swift.git
cd ddd-swift

# Install dependencies
pnpm install

# Build the project
pnpm run build

# Run tests to verify setup
pnpm test:ci
```

### Development Commands

```bash
# Build TypeScript to JavaScript
pnpm run build

# Run tests in watch mode
pnpm test

# Run tests once (CI mode)
pnpm test:ci

# Lint code
pnpm run lint

# Auto-fix linting issues
pnpm run lint:fix

# Format code with Prettier
pnpm run format

# Type check without emitting
pnpm run typecheck

# Run all quality checks before committing
pnpm run lint && pnpm run typecheck && pnpm test:ci
```

### Local Testing

To test your changes with a real Swift project:

```bash
# Link your local version globally
pnpm link --global

# Navigate to a test Swift project
cd /path/to/test-swift-project

# Run your local version
ddd-swift analyze

# Start MCP server
ddd-swift serve
```

To test MCP integration with Claude Code:

1. Update `claude_desktop_config.json` to point to your local build:
```json
{
  "mcpServers": {
    "ddd-swift": {
      "command": "node",
      "args": ["/path/to/your/ddd-swift/dist/cli.js", "serve"]
    }
  }
}
```

2. Restart Claude Code
3. Test with a Swift project

---

## Project Architecture

### Directory Structure

```
ddd-swift/
├── src/
│   ├── model/              # Domain model and persistence
│   │   ├── types.ts        # Core type definitions
│   │   └── storage.ts      # JSON file I/O
│   ├── analyzer/           # Swift code analysis
│   │   ├── swift-parser.ts        # Pattern detection
│   │   ├── project-scanner.ts     # File system scanning
│   │   └── aggregate-builder.ts   # Aggregate construction
│   ├── agent/              # Model update orchestration
│   │   └── update-model.ts        # Main update logic
│   ├── server.ts           # MCP server implementation
│   ├── cli.ts              # CLI entry point
│   └── index.ts            # Library entry point
├── tests/                  # Test files
│   ├── model.test.ts
│   ├── analyzer.test.ts
│   └── server.test.ts
├── hooks/                  # Git hooks
│   └── post-commit
└── templates/              # File templates
    └── CLAUDE.md
```

### Key Components

#### 1. Model Layer (`src/model/`)

**types.ts** - Core domain types:
- `Aggregate`: Base type for all aggregates
- `ScreenAggregate`: View + ViewModel + state
- `ServiceAggregate`: Protocol + implementation
- `ModelAggregate`: Data models
- `ProjectModel`: Container for all aggregates

**storage.ts** - Persistence:
- `saveModel()`: Write ProjectModel to `.ddd/model.json`
- `loadModel()`: Read ProjectModel from disk
- JSON serialization with pretty printing

#### 2. Analyzer Layer (`src/analyzer/`)

**swift-parser.ts** - Pattern detection:
- Regex-based Swift code analysis
- Identifies Views, ViewModels, Services, Models
- Extracts properties, protocols, dependencies

**project-scanner.ts** - File discovery:
- Recursive `.swift` file scanning
- Filters out build artifacts and dependencies
- Returns file paths for analysis

**aggregate-builder.ts** - Aggregate construction:
- Groups related files (e.g., `GameView` + `GameViewModel`)
- Infers dependencies from imports and types
- Creates typed aggregate objects

#### 3. Agent Layer (`src/agent/`)

**update-model.ts** - Orchestration:
- Scans project for Swift files
- Analyzes each file
- Builds aggregates
- Saves updated model
- Reports changes

#### 4. Server Layer (`src/server.ts`)

MCP server exposing 4 tools:
- `list_aggregates`: Query aggregates by type
- `describe_aggregate`: Get aggregate details
- `query_dependencies`: Find dependency relationships
- `get_model_stats`: Project overview

Uses `@modelcontextprotocol/sdk` for stdio transport.

#### 5. CLI Layer (`src/cli.ts`)

Command-line interface:
- `analyze` / `update`: Update model for a project
- `serve`: Start MCP server
- `help`: Show usage information

---

## Code Standards

### TypeScript Requirements

**Strict Mode:** All code must pass TypeScript strict mode checks.

**No `any` types:**
```typescript
// ❌ Bad
function parse(content: any): any { }

// ✅ Good
function parse(content: string): ParseResult { }
```

**Explicit return types:**
```typescript
// ❌ Bad
function getAggregates(type: string) {
  return aggregates.filter(a => a.type === type);
}

// ✅ Good
function getAggregates(type: string): Aggregate[] {
  return aggregates.filter(a => a.type === type);
}
```

**Proper async/await:**
```typescript
// ❌ Bad
function loadFile(path: string): Promise<any> {
  return fs.promises.readFile(path);
}

// ✅ Good
async function loadFile(path: string): Promise<string> {
  return await fs.promises.readFile(path, 'utf-8');
}
```

### ESLint Rules

Key enforced rules:
- `@typescript-eslint/explicit-function-return-type`: warn
- `@typescript-eslint/no-unused-vars`: error (except `_` prefix)
- `@typescript-eslint/no-explicit-any`: error
- All Prettier rules: error

Run `pnpm run lint` to check compliance.

### Code Style

**Naming Conventions:**
- Variables/functions: `camelCase`
- Types/interfaces: `PascalCase`
- Constants: `UPPER_SNAKE_CASE`
- File names: `kebab-case.ts`

**File Organization:**
```typescript
// 1. Imports (external first, then internal)
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { loadModel } from './model/storage.js';

// 2. Types/interfaces
interface AnalyzerOptions {
  verbose?: boolean;
}

// 3. Constants
const DEFAULT_MODEL_PATH = '.ddd/model.json';

// 4. Functions (exported first, then private)
export function analyzeProject(): void { }

function internalHelper(): void { }
```

**Documentation:**
```typescript
/**
 * Parse a Swift file and extract structural information
 *
 * @param filePath - Absolute path to the Swift file
 * @param content - File content as string
 * @returns Parsed file information or null if not parseable
 */
export function parseSwiftFile(
  filePath: string,
  content: string
): ParsedFile | null {
  // Implementation
}
```

---

## Testing

### Test Framework

We use **Vitest** for all tests.

### Writing Tests

**Location:** Tests mirror `src/` structure in `tests/` directory.

**Example test structure:**
```typescript
import { describe, it, expect } from 'vitest';
import { parseSwiftFile } from '../src/analyzer/swift-parser.js';

describe('Swift Parser', () => {
  describe('parseSwiftFile', () => {
    it('should detect SwiftUI View', () => {
      const content = `
        import SwiftUI

        struct GameView: View {
          var body: some View {
            Text("Hello")
          }
        }
      `;

      const result = parseSwiftFile('/test/GameView.swift', content);

      expect(result).not.toBeNull();
      expect(result?.type).toBe('View');
      expect(result?.name).toBe('GameView');
    });

    it('should return null for non-Swift content', () => {
      const content = 'not valid swift';
      const result = parseSwiftFile('/test/Invalid.swift', content);
      expect(result).toBeNull();
    });
  });
});
```

**Testing Principles:**
- Test both happy paths and edge cases
- Use descriptive test names
- Create fixtures for complex Swift code
- Mock file system operations when appropriate
- Aim for high coverage on core logic

### Running Tests

```bash
# Watch mode (for development)
pnpm test

# Single run (for CI)
pnpm test:ci

# Run specific test file
pnpm test swift-parser.test.ts

# Run with coverage
pnpm test:ci --coverage
```

---

## Making Changes

### Workflow

1. **Create a feature branch:**
```bash
git checkout -b feature/my-new-feature
```

2. **Make your changes:**
- Follow code standards
- Add tests for new functionality
- Update documentation if needed

3. **Verify quality:**
```bash
pnpm run lint
pnpm run typecheck
pnpm test:ci
```

4. **Build to ensure no compilation errors:**
```bash
pnpm run build
```

5. **Test with a real Swift project:**
```bash
pnpm link --global
cd /path/to/test-project
ddd-swift analyze
```

### Common Development Tasks

#### Adding a New Pattern Detector

1. Update `src/analyzer/swift-parser.ts` with new regex patterns
2. Add corresponding type to `src/model/types.ts` if needed
3. Update `src/analyzer/aggregate-builder.ts` to handle new pattern
4. Add tests in `tests/analyzer.test.ts`
5. Update documentation in `USAGE.md`

#### Adding a New MCP Tool

1. Define tool schema in `src/server.ts`
2. Implement handler function
3. Add tool to server's tool list
4. Add tests in `tests/server.test.ts`
5. Document in `README.md` MCP Tools section

#### Improving Aggregate Building

1. Update logic in `src/analyzer/aggregate-builder.ts`
2. Add tests with real-world Swift examples
3. Test with actual Swift projects
4. Update expected behavior in `USAGE.md`

### Documentation Updates

When making changes, update relevant documentation:

- **README.md** - API reference, quick start, examples
- **USAGE.md** - User guide, patterns, best practices
- **CONTRIBUTE.md** - Developer guide (this file)
- **CLAUDE.md** - Instructions for Claude Code
- **plan.md** - Architecture decisions (if applicable)

---

## Submitting a Pull Request

### Before Submitting

**Checklist:**
- [ ] All tests pass (`pnpm test:ci`)
- [ ] No linting errors (`pnpm run lint`)
- [ ] Type checking passes (`pnpm run typecheck`)
- [ ] Code is formatted (`pnpm run format`)
- [ ] Documentation is updated
- [ ] Tested with a real Swift project
- [ ] Commit messages are clear and descriptive

### PR Guidelines

**Title Format:**
```
Add support for Coordinator pattern detection
Fix aggregate builder for multi-module projects
Update documentation for MCP tool usage
```

**Description Template:**
```markdown
## Summary
Brief description of what this PR does.

## Changes
- Added X feature
- Fixed Y bug
- Updated Z documentation

## Testing
- Ran tests: all passing
- Tested with Swift project: [project name]
- Verified MCP integration with Claude Code

## Breaking Changes
None / Describe any breaking changes

## Related Issues
Fixes #123
Related to #456
```

**Commit Messages:**
- Use clear, concise messages
- Start with a verb (Add, Fix, Update, Remove)
- Reference issues when applicable

### Review Process

1. Automated checks will run on your PR
2. A maintainer will review your code
3. Address any feedback
4. Once approved, your PR will be merged

---

## Architecture Decisions

### Why Regex Over AST Parsing?

**Decision:** Use regex patterns for Swift analysis instead of full AST parsing.

**Reasoning:**
- Lightweight and fast
- No Swift compiler dependency
- Sufficient for structural pattern detection
- Easy to maintain and extend

**Trade-offs:**
- Less precise than AST
- May miss edge cases
- Requires careful regex crafting

### Why JSON Storage?

**Decision:** Store model in JSON files (`.ddd/model.json`).

**Reasoning:**
- Human-readable
- Versionable in git
- Easy to debug
- No database dependency

**Trade-offs:**
- Not suitable for very large projects (1000+ files)
- No query optimization
- Full file read/write on updates

### Why MCP?

**Decision:** Use Model Context Protocol for Claude integration.

**Reasoning:**
- Standard protocol for AI tool integration
- Clean separation between analysis and AI
- Reusable across different AI systems
- Structured queries instead of RAG

---

## Getting Help

- **Questions:** Open a GitHub Discussion
- **Bugs:** Open a GitHub Issue
- **Features:** Open a GitHub Issue with "enhancement" label
- **Security:** Email security concerns to accounts@mment.co

---

## Release Process

(For maintainers)

1. Update version in `package.json`
2. Update CHANGELOG.md
3. Run `pnpm run prepublishOnly` to verify build
4. Commit version bump
5. Create git tag: `git tag v1.0.0`
6. Push tag: `git push --tags`
7. Publish to npm: `pnpm publish`

---

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
