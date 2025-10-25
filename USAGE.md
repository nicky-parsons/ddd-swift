# Swift DDD MCP - Usage Guide

This guide explains how to set up a new or existing Xcode project to work with Swift DDD MCP and Claude Code, including recommended patterns and practices.

## Table of Contents

1. [Quick Start](#quick-start)
2. [Recommended Swift/iOS Patterns](#recommended-swiftios-patterns)
3. [Configuring Claude Code](#configuring-claude-code)
4. [Best Practices](#best-practices)
5. [Working with Claude](#working-with-claude)
6. [Troubleshooting](#troubleshooting)

---

## Quick Start

### Prerequisites

- Node.js >= 22.20.0 (includes npx)
- Xcode project using Swift
- Claude Code installed

### Setup (3 Simple Steps)

**Step 1: Initialize your Xcode project**

```bash
# Navigate to your Xcode project root
cd /path/to/YourApp

# Run the interactive setup
npx ddd-swift init
```

This will:
- Create `.claude/CLAUDE.md` with instructions for Claude
- Add `.ddd/` to `.gitignore`
- Optionally install git post-commit hook for auto-updates
- Generate the initial domain model

**Step 2: Configure Claude Code**

Add to `claude_desktop_config.json`:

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

**macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
**Linux:** `~/.config/Claude/claude_desktop_config.json`
**Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

**Step 3: Restart Claude Code**

That's it! You're ready to use Claude Code with your Swift project.

### Updating the Model

After making code changes:

```bash
npx ddd-swift analyze
```

**Note:** If you installed the git hook during `init`, this happens automatically on every commit!

---

## Recommended Swift/iOS Patterns

Swift DDD MCP works best when your codebase follows common Swift/iOS architectural patterns. The analyzer is optimized to detect these patterns:

### 1. **MVVM Architecture**

The analyzer groups related View and ViewModel files into **Screen Aggregates**.

#### Views (SwiftUI)

```swift
import SwiftUI

struct GameView: View {
    @StateObject private var viewModel: GameViewModel
    @State private var isShowingSettings = false

    var body: some View {
        VStack {
            Text("Score: \(viewModel.score)")
            Button("Play") {
                viewModel.startGame()
            }
        }
    }
}
```

**Key characteristics:**
- Conforms to `View` protocol
- Uses `@State`, `@StateObject`, `@ObservedObject` for local state
- SwiftUI import
- Naming: `*View.swift`

#### ViewModels (Observable)

```swift
import Foundation
import Observation

@Observable
class GameViewModel {
    var score: Int = 0
    var currentWord: String = ""

    private let audioService: AudioServiceProtocol

    func startGame() {
        // Game logic
    }
}
```

**Key characteristics:**
- Uses `@Observable` macro (Swift 5.9+) or `ObservableObject` protocol
- Properties use `@Published` (for ObservableObject) or are plain vars (for @Observable)
- Contains business logic
- Naming: `*ViewModel.swift`

**Legacy ObservableObject:**

```swift
import Combine

class GameViewModel: ObservableObject {
    @Published var score: Int = 0
    @Published var currentWord: String = ""

    private let audioService: AudioServiceProtocol
}
```

### 2. **Protocol-Oriented Services**

The analyzer groups protocol definitions and implementations into **Service Aggregates**.

#### Service Protocol

```swift
import Foundation

protocol AudioServiceProtocol {
    func play(sound: String) async throws
    func stop()
    func setVolume(_ volume: Float)
}
```

**Key characteristics:**
- Protocol definition
- Naming: `*ServiceProtocol.swift` or `*Service.swift`

#### Service Implementation

```swift
import Foundation
import AVFoundation

class AudioService: AudioServiceProtocol {
    private var player: AVAudioPlayer?

    func play(sound: String) async throws {
        // Implementation
    }

    func stop() {
        player?.stop()
    }

    func setVolume(_ volume: Float) {
        player?.volume = volume
    }
}
```

**Key characteristics:**
- Conforms to service protocol
- Contains implementation details
- Naming: `*Service.swift`

### 3. **Data Models**

The analyzer creates individual **Model Aggregates** for data models.

```swift
import Foundation

struct User: Codable, Identifiable {
    let id: String
    let name: String
    let email: String?
    let createdAt: Date
}
```

**Key characteristics:**
- Conforms to `Codable`, `Decodable`, or `Encodable`
- Struct or class for data representation
- Naming: Can be anything, detected by `Codable` conformance

### 4. **Recommended File Structure**

```
YourApp/
├── Views/
│   ├── Game/
│   │   ├── GameView.swift
│   │   └── GameViewModel.swift
│   ├── Settings/
│   │   ├── SettingsView.swift
│   │   └── SettingsViewModel.swift
│   └── Shared/
│       └── LoadingView.swift
├── Services/
│   ├── AudioServiceProtocol.swift
│   ├── AudioService.swift
│   ├── NetworkServiceProtocol.swift
│   └── NetworkService.swift
├── Models/
│   ├── User.swift
│   ├── Word.swift
│   └── GameSession.swift
└── .ddd/
    └── model.json
```

---

## Configuring Claude Code

Already covered in [Quick Start](#quick-start)! Just add the MCP server config and restart Claude Code.

To verify it's working, ask Claude:
> What MCP tools do you have available?

You should see: `list_aggregates`, `describe_aggregate`, `query_dependencies`, `get_model_stats`

---

## Best Practices

### 1. Keep the Model Updated

**Automatic (Recommended):**
- Say "yes" when `npx ddd-swift init` asks about installing the git hook
- Model updates automatically on every commit

**Manual:**
```bash
npx ddd-swift analyze
```

Run this after:
- Creating new files
- Renaming files
- Changing architecture patterns
- Before starting a Claude Code session (if not using git hook)

### 2. Structure Your Questions for Claude

The `.claude/CLAUDE.md` file created by `init` already tells Claude to use the MCP tools, but you can be explicit:

**Better:**
> "Show me all the screens in the app"

**Best:**
> "Use the ddd-swift tools to list all screens, then describe the Game screen"

Claude should automatically prefer MCP tools thanks to the CLAUDE.md instructions, but being explicit never hurts!

### 3. Naming Conventions

Follow consistent naming to help the analyzer:

**Views:**
- `GameView.swift` ✅
- `game_view.swift` ❌
- `Game.swift` (ambiguous) ⚠️

**ViewModels:**
- `GameViewModel.swift` ✅
- `GameVM.swift` ❌
- `GameController.swift` (old UIKit pattern) ❌

**Services:**
- `AudioService.swift` ✅
- `AudioServiceProtocol.swift` ✅
- `Audio.swift` ❌

### 4. Aggregate Organization

**Good Structure:**
```
Views/
├── Game/
│   ├── GameView.swift          → Screen: Game
│   └── GameViewModel.swift     → Screen: Game
└── Settings/
    ├── SettingsView.swift      → Screen: Settings
    └── SettingsViewModel.swift → Screen: Settings
```

**Avoid:**
```
Views/
├── GameView.swift
├── SettingsView.swift
ViewModels/
├── GameViewModel.swift
└── SettingsViewModel.swift
```

While this works, co-locating related files makes the aggregate boundaries clearer.

### 5. Dependency Management

Keep dependencies explicit and injected:

```swift
// ✅ Good - dependency visible in type signature
class GameViewModel {
    private let audioService: AudioServiceProtocol

    init(audioService: AudioServiceProtocol) {
        self.audioService = audioService
    }
}

// ❌ Bad - hidden dependency
class GameViewModel {
    func startGame() {
        AudioService.shared.play(sound: "start")
    }
}
```

The analyzer can detect the first pattern via type annotations.

---

## Working with Claude

### Example Session 1: Understanding Project Structure

```
You: I'm new to this codebase. Can you give me an overview using ddd-swift?

Claude: *Uses get_model_stats*

This project has:
- 5 Screens (Game, Settings, Results, Profile, Leaderboard)
- 3 Services (Audio, Network, Storage)
- 4 Models (User, Word, GameSession, Score)

You: Show me the Game screen structure

Claude: *Uses describe_aggregate for "Game"*

The Game screen consists of:
- GameView.swift
- GameViewModel.swift

Dependencies:
- AudioService (for sound effects)
- NetworkService (for multiplayer)

State:
- @State isPlaying: Bool
- @Published score: Int
- @Published currentWord: String
```

### Example Session 2: Adding a New Feature

```
You: I want to add a achievements system. Where should I start?

Claude: *Uses list_aggregates to understand current structure*

Based on your architecture, I recommend:

1. Create a new Model: `Achievement.swift`
2. Create a Service: `AchievementService.swift` + `AchievementServiceProtocol.swift`
3. Add a Screen: `AchievementsView.swift` + `AchievementsViewModel.swift`
4. Update GameViewModel to depend on AchievementService

After I create these files, run `ddd-swift update` to update the model.

You: Go ahead and create them

Claude: *Creates the files*

Done! Now run:
```bash
ddd-swift update
```

This will add:
- Model: Achievement
- Service: AchievementService
- Screen: Achievements

And will show that GameViewModel now depends on AchievementService.
```

### Example Session 3: Refactoring

```
You: The Game screen is getting too complex. Can you help me split it?

Claude: *Uses describe_aggregate to see Game structure*

I see the Game screen has:
- Game logic
- UI state management
- Audio handling
- Network sync

Let's split this:

1. Keep GameView + GameViewModel for core game
2. Extract GameCoordinator for navigation
3. Create separate GameAudioController

*Uses query_dependencies to see what depends on Game*

I also see Results screen depends on Game. We'll need to update that.

Shall I proceed with the refactoring?
```

---

## Troubleshooting

### Model Not Updating

**Symptoms:** Running `npx ddd-swift analyze` shows "No changes detected" even after adding files.

**Solutions:**
1. Check file names follow conventions (`*View.swift`, `*ViewModel.swift`)
2. Verify files conform to expected patterns (`: View`, `: ObservableObject`)
3. Check files are actually `.swift` files, not `.txt` or other extensions
4. Look for syntax errors preventing parsing

### Claude Not Using MCP Tools

**Symptoms:** Claude reads files directly instead of using ddd-swift tools.

**Solutions:**
1. Verify MCP server is configured in `claude_desktop_config.json`
2. Restart Claude Code after config changes
3. Explicitly ask Claude to use the tools: "Use the ddd-swift tools to..."
4. Add `.claude/CLAUDE.md` with instructions
5. Check Claude Code logs for MCP connection errors

### Aggregates Not Grouped Correctly

**Symptoms:** `GameView.swift` and `GameViewModel.swift` appear as separate aggregates.

**Solutions:**
1. Ensure files have matching base names:
   - ✅ `GameView.swift` + `GameViewModel.swift` → "Game"
   - ❌ `GameScreen.swift` + `GameViewModel.swift` → Won't match
2. Check files are in the same or related directories
3. Verify naming follows conventions exactly

### Git Hook Not Running

**Symptoms:** Model doesn't update after commits.

**Solutions:**
1. Verify hook is executable: `chmod +x .git/hooks/post-commit`
2. Check hook file location: `.git/hooks/post-commit` (no extension)
3. Verify `ddd-swift` command is available in PATH
4. Check hook output for errors: commits should show update messages
5. Test manually: `.git/hooks/post-commit`

### MCP Server Won't Start

**Symptoms:** Claude Code can't connect to ddd-swift MCP server.

**Solutions:**
1. Verify Node.js version: `node --version` (need >= 22.20.0)
2. Check ddd-swift builds: `pnpm run build`
3. Test CLI directly: `ddd-swift serve`
4. Check path in config is absolute, not relative
5. Look at Claude Code logs for error messages

### Performance Issues

**Symptoms:** `npx ddd-swift analyze` is slow on large projects.

**Solutions:**
1. Add directories to skip (already skipped: `node_modules`, `.build`, `DerivedData`, `Pods`)
2. Consider excluding generated code directories
3. Run updates less frequently (skip git hook during init, run manually as needed)

---

## Advanced Configuration

### Custom Hook Scripts

You can modify `.git/hooks/post-commit` to add custom logic:

```bash
#!/bin/bash
# .git/hooks/post-commit

# Only update if Swift files changed
if git diff --name-only HEAD~1 HEAD | grep -q "\.swift$"; then
    echo "Swift files changed, updating model..."
    npx ddd-swift analyze
else
    echo "No Swift files changed, skipping model update"
fi
```

### CI/CD Integration

Add model validation to your CI pipeline:

```yaml
# .github/workflows/validate-architecture.yml
name: Validate Architecture

on: [pull_request]

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2

      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '22'

      - name: Generate model
        run: npx ddd-swift analyze

      - name: Check for architecture violations
        run: |
          # Add custom validation scripts here
          # e.g., check dependency rules, naming conventions, etc.
```

### Multi-Project Support

If you have multiple Xcode projects (iOS + watchOS + Widget):

```bash
# Initialize all projects
npx ddd-swift init ./iOS
npx ddd-swift init ./watchOS
npx ddd-swift init ./Widget

# Update all projects
npx ddd-swift analyze ./iOS
npx ddd-swift analyze ./watchOS
npx ddd-swift analyze ./Widget

# Or create a script
#!/bin/bash
for dir in iOS watchOS Widget; do
    echo "Updating $dir..."
    npx ddd-swift analyze ./$dir
done
```

---

## Next Steps

1. Run `npx ddd-swift init` in your Xcode project
2. Configure Claude Code with the MCP server
3. Restart Claude Code
4. Ask Claude to explore your codebase using the ddd-swift tools
5. Refine your code patterns to match the recommended conventions

## Getting Help

- **GitHub Issues**: Report bugs or request features
- **Documentation**: See [README.md](README.md) for technical details
- **Examples**: Check `examples/sample-ios-project/` for reference

---

## Appendix: Complete Example Project Setup

Here's a complete step-by-step for a new project:

```bash
# 1. Create new Xcode project
# (Use Xcode to create "MyApp" with SwiftUI)

# 2. Navigate to project
cd MyApp

# 3. Run interactive setup (does everything!)
npx ddd-swift init

# 4. Configure Claude Desktop
# Edit: ~/Library/Application Support/Claude/claude_desktop_config.json
# Add:
{
  "mcpServers": {
    "ddd-swift": {
      "command": "npx",
      "args": ["ddd-swift", "serve"]
    }
  }
}

# 5. Restart Claude Code

# 6. Open project in Claude Code
# You're ready to go!
```

That's it! The `init` command handles all the setup automatically.
