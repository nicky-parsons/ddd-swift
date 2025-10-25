# Swift DDD MCP - Usage Guide

This guide explains how to set up a new or existing Xcode project to work with Swift DDD MCP and Claude Code, including recommended patterns and practices.

## Table of Contents

1. [Quick Start](#quick-start)
2. [Recommended Swift/iOS Patterns](#recommended-swiftios-patterns)
3. [Setting Up Your Xcode Project](#setting-up-your-xcode-project)
4. [Configuring Claude Code](#configuring-claude-code)
5. [Best Practices](#best-practices)
6. [Working with Claude](#working-with-claude)
7. [Troubleshooting](#troubleshooting)

---

## Quick Start

### Prerequisites

- Node.js >= 22.20.0
- pnpm installed globally
- Xcode project using Swift
- Claude Code CLI installed

### Installation

```bash
# Clone/download swift-ddd-mcp
cd swift-ddd-mcp

# Install dependencies
pnpm install

# Build the project
pnpm run build

# Link globally (optional but recommended)
pnpm link --global
```

### Quick Setup with Script (Recommended)

```bash
# Navigate to your Xcode project root
cd /path/to/YourApp

# Run the setup script
/path/to/swift-ddd-mcp/scripts/setup-xcode-project.sh

# Follow the prompts
```

The setup script will:
- Create `.claude/CLAUDE.md` with instructions for Claude
- Add `.swift-ddd/` to `.gitignore`
- Install git post-commit hook (optional)
- Generate initial model

### Manual Setup

```bash
# Navigate to your Xcode project root
cd /path/to/YourApp

# Generate initial model
swift-ddd analyze

# Verify model was created
cat .swift-ddd/model.json
```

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
└── .swift-ddd/
    └── model.json
```

---

## Setting Up Your Xcode Project

### Step 1: Configure Your Project for Swift DDD Patterns

If you're starting a new project or refactoring an existing one:

1. **Adopt MVVM**: Separate Views from ViewModels
2. **Use Protocol-Oriented Design**: Define protocols for services
3. **Make Models Codable**: Use `Codable` for data models
4. **Consistent Naming**: Follow `*View`, `*ViewModel`, `*Service` conventions

### Step 2: Add `.swift-ddd` to `.gitignore`

The model file is generated from your code, so you generally don't want to commit it:

```bash
echo ".swift-ddd/" >> .gitignore
```

**However**, you might want to commit it if:
- You want to track structural changes over time
- Multiple team members use Claude Code with this MCP server
- You want CI/CD to validate architecture compliance

### Step 3: Set Up Git Hooks (Optional but Recommended)

This keeps the model automatically updated as you commit code:

```bash
# Copy the post-commit hook
cp /path/to/swift-ddd-mcp/hooks/post-commit .git/hooks/

# Make it executable
chmod +x .git/hooks/post-commit
```

Now, every time you commit, the model will automatically update.

### Step 4: Create `.claude` Directory for Claude Code

Create a `.claude` directory in your project root to provide Claude with project-specific instructions:

```bash
mkdir -p .claude
```

### Step 5: Add `CLAUDE.md` Instructions

Create `.claude/CLAUDE.md` to tell Claude how to work with your project:

```markdown
# Project: YourApp

This is a Swift/iOS project using SwiftUI and MVVM architecture.

## Architecture

- **MVVM**: All screens follow View + ViewModel pattern
- **Protocol-Oriented Services**: Services are defined via protocols
- **Reactive State**: ViewModels use @Observable or ObservableObject

## Swift DDD MCP

This project uses Swift DDD MCP to maintain a structural model.

**IMPORTANT**: Before exploring the codebase or answering questions about architecture:

1. Use the `get_model_stats` tool to understand the project structure
2. Use `list_aggregates` to see all screens, services, and models
3. Use `describe_aggregate` to get details about specific components
4. Use `query_dependencies` to understand relationships

Only read actual Swift files when you need implementation details.

## Examples

**Understanding the project:**
```
Tool: get_model_stats
```

**Finding all screens:**
```
Tool: list_aggregates
Args: { "type": "Screen" }
```

**Understanding a specific screen:**
```
Tool: describe_aggregate
Args: { "type": "Screen", "name": "Game" }
```

**Finding dependencies:**
```
Tool: query_dependencies
Args: { "aggregateName": "Game" }
```

## Code Style

- Use Swift concurrency (async/await) for asynchronous operations
- Prefer value types (structs) over reference types (classes) when possible
- Use protocol extensions for default implementations
- Follow SwiftUI best practices (single responsibility views, view composition)

## Running swift-ddd

To update the model after code changes:
```bash
swift-ddd update
```

The model should stay in sync automatically via git hooks.
```

### Step 6: Add Claude Code Hooks (Optional)

Create `.claude/hooks.json` to automatically update the model when Claude makes changes:

```json
{
  "hooks": {
    "onFileChange": "swift-ddd update",
    "onProjectOpen": "swift-ddd update"
  }
}
```

**Note**: This requires Claude Code to support project hooks. Check the latest Claude Code documentation for hook support.

---

## Configuring Claude Code

### Step 1: Add Swift DDD MCP to Claude Desktop Config

Edit your `claude_desktop_config.json`:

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

If you didn't install globally, use the full path:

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

**macOS location:**
```
~/Library/Application Support/Claude/claude_desktop_config.json
```

**Linux location:**
```
~/.config/Claude/claude_desktop_config.json
```

**Windows location:**
```
%APPDATA%\Claude\claude_desktop_config.json
```

### Step 2: Restart Claude Code

After updating the config:

1. Quit Claude Code completely
2. Restart Claude Code
3. Open your Xcode project directory

### Step 3: Verify MCP Tools Are Available

In Claude Code, you can verify the tools are loaded:

```
You: What MCP tools do you have available?

Claude: I have access to the following swift-ddd tools:
- list_aggregates
- describe_aggregate
- query_dependencies
- get_model_stats
```

---

## Best Practices

### 1. Keep the Model Updated

**Automatic (Recommended):**
- Install the git post-commit hook
- Model updates on every commit

**Manual:**
```bash
swift-ddd update
```

Run this after:
- Creating new files
- Renaming files
- Changing architecture patterns
- Before starting a Claude Code session

### 2. Structure Your Questions for Claude

**❌ Bad (Claude reads everything):**
> "Show me all the screens in the app"

**✅ Good (Claude uses MCP tools):**
> "Use the swift-ddd tools to list all screens, then describe the Game screen"

**❌ Bad:**
> "How is the audio system implemented?"

**✅ Good:**
> "Use swift-ddd to find the Audio service aggregate and its dependencies"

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
You: I'm new to this codebase. Can you give me an overview using swift-ddd?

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

After I create these files, run `swift-ddd update` to update the model.

You: Go ahead and create them

Claude: *Creates the files*

Done! Now run:
```bash
swift-ddd update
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

**Symptoms:** Running `swift-ddd update` shows "No changes detected" even after adding files.

**Solutions:**
1. Check file names follow conventions (`*View.swift`, `*ViewModel.swift`)
2. Verify files conform to expected patterns (`: View`, `: ObservableObject`)
3. Check files are actually `.swift` files, not `.txt` or other extensions
4. Look for syntax errors preventing parsing

### Claude Not Using MCP Tools

**Symptoms:** Claude reads files directly instead of using swift-ddd tools.

**Solutions:**
1. Verify MCP server is configured in `claude_desktop_config.json`
2. Restart Claude Code after config changes
3. Explicitly ask Claude to use the tools: "Use the swift-ddd tools to..."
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
3. Verify `swift-ddd` command is available in PATH
4. Check hook output for errors: commits should show update messages
5. Test manually: `.git/hooks/post-commit`

### MCP Server Won't Start

**Symptoms:** Claude Code can't connect to swift-ddd MCP server.

**Solutions:**
1. Verify Node.js version: `node --version` (need >= 22.20.0)
2. Check swift-ddd builds: `pnpm run build`
3. Test CLI directly: `swift-ddd serve`
4. Check path in config is absolute, not relative
5. Look at Claude Code logs for error messages

### Performance Issues

**Symptoms:** `swift-ddd update` is slow on large projects.

**Solutions:**
1. Add directories to skip (already skipped: `node_modules`, `.build`, `DerivedData`, `Pods`)
2. Consider excluding generated code directories
3. Run updates less frequently (remove git hook, run manually)

---

## Advanced Configuration

### Custom Hook Scripts

You can create custom hooks that run swift-ddd update with additional logic:

```bash
#!/bin/bash
# .git/hooks/post-commit

# Only update if Swift files changed
if git diff --name-only HEAD~1 HEAD | grep -q "\.swift$"; then
    echo "Swift files changed, updating model..."
    swift-ddd update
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

      - name: Install swift-ddd
        run: |
          npm install -g pnpm
          git clone https://github.com/yourorg/swift-ddd-mcp
          cd swift-ddd-mcp
          pnpm install
          pnpm run build
          pnpm link --global

      - name: Generate model
        run: swift-ddd update

      - name: Check for architecture violations
        run: |
          # Add custom validation scripts here
          # e.g., check dependency rules, naming conventions, etc.
```

### Multi-Project Support

If you have multiple Xcode projects (iOS + watchOS + Widget):

```bash
# Update all projects
swift-ddd update ./iOS
swift-ddd update ./watchOS
swift-ddd update ./Widget

# Or create a script
#!/bin/bash
for dir in iOS watchOS Widget; do
    echo "Updating $dir..."
    swift-ddd update ./$dir
done
```

---

## Next Steps

1. **Set up your project** following the steps above
2. **Generate the initial model**: `swift-ddd update`
3. **Configure Claude Code** with the MCP server
4. **Try a test session** with Claude asking it to explore your codebase
5. **Iterate on patterns** to improve aggregate detection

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

# 3. Install swift-ddd globally (one-time)
cd ~/Downloads/swift-ddd-mcp
pnpm install && pnpm run build && pnpm link --global

# 4. Back to your project
cd ~/Developer/MyApp

# 5. Create .claude directory
mkdir .claude

# 6. Add CLAUDE.md
cat > .claude/CLAUDE.md << 'EOF'
# MyApp

Swift/iOS app using MVVM + SwiftUI.

Use swift-ddd MCP tools before reading files:
- get_model_stats
- list_aggregates
- describe_aggregate
- query_dependencies
EOF

# 7. Generate initial model
swift-ddd update

# 8. Set up git hook
cp ~/Downloads/swift-ddd-mcp/hooks/post-commit .git/hooks/
chmod +x .git/hooks/post-commit

# 9. Add to .gitignore
echo ".swift-ddd/" >> .gitignore

# 10. Configure Claude Desktop (edit the JSON file)
# Add swift-ddd MCP server to claude_desktop_config.json

# 11. Restart Claude Code

# 12. Open project in Claude Code
# You're ready to go!
```
