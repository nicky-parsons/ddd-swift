# YourApp - Swift/iOS Project

This is a Swift/iOS project using SwiftUI and MVVM architecture, with Swift DDD MCP integration.

## Architecture Patterns

This codebase follows these patterns:

- **MVVM**: All screens use View + ViewModel pattern
- **Protocol-Oriented Services**: Services defined via protocols with concrete implementations
- **Reactive State Management**: ViewModels use `@Observable` (Swift 5.9+) or `ObservableObject`
- **Dependency Injection**: Services injected into ViewModels via initializers

## Swift DDD MCP Integration

**IMPORTANT**: This project uses Swift DDD MCP to maintain a structural model of the codebase.

### Before Reading Files

Always use the Swift DDD MCP tools to understand the architecture BEFORE reading individual files:

1. **Get overview**: Use `get_model_stats` to see project size and structure
2. **List components**: Use `list_aggregates` to see screens, services, or models
3. **Get details**: Use `describe_aggregate` to understand specific components
4. **Check relationships**: Use `query_dependencies` to see what depends on what

### Example Workflow

**Understanding the project:**
```
Tool: get_model_stats
→ Shows: 5 Screens, 3 Services, 4 Models
```

**Finding all screens:**
```
Tool: list_aggregates
Args: { "type": "Screen" }
→ Returns: Game, Settings, Results, etc.
```

**Understanding a specific screen:**
```
Tool: describe_aggregate
Args: { "type": "Screen", "name": "Game" }
→ Returns: Files, dependencies, state properties
```

**Finding what depends on a service:**
```
Tool: query_dependencies
Args: { "aggregateName": "AudioService" }
→ Returns: dependsOn: [], dependedOnBy: ["Game", "Results"]
```

### When to Read Files

Only read actual Swift files when you need:
- Implementation details
- Specific logic or algorithms
- Code to refactor or debug
- Exact property/method signatures

The MCP tools give you the structural overview without reading every file.

## Updating the Model

The model is automatically kept in sync via git hooks. If you need to manually update:

```bash
swift-ddd update
```

Run this after:
- Creating new files
- Renaming files
- Restructuring the project

## Code Style Guidelines

- Use Swift concurrency (`async`/`await`) for asynchronous operations
- Prefer value types (`struct`) over reference types (`class`) when possible
- Use protocol extensions for default implementations
- Keep views small and composable
- Extract complex logic to ViewModels or Services
- Make dependencies explicit via initializer injection

## File Organization

```
YourApp/
├── Views/
│   ├── Game/
│   │   ├── GameView.swift
│   │   └── GameViewModel.swift
│   └── Settings/
│       ├── SettingsView.swift
│       └── SettingsViewModel.swift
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
    └── model.json (generated)
```

## Common Tasks

### Adding a New Screen

1. Create `*View.swift` and `*ViewModel.swift` files
2. Run `swift-ddd update` (or let git hook do it)
3. The new screen will appear as a Screen aggregate

### Adding a New Service

1. Create `*ServiceProtocol.swift` for the interface
2. Create `*Service.swift` for the implementation
3. Run `swift-ddd update`
4. The new service will appear as a Service aggregate

### Adding a New Model

1. Create a `struct` or `class` conforming to `Codable`
2. Run `swift-ddd update`
3. The new model will appear as a Model aggregate

## Testing

When writing tests:
- Unit test ViewModels independently
- Mock services using protocol conformance
- Use SwiftUI preview providers for View testing

## Best Practices

1. **Naming Conventions**:
   - Views: `GameView.swift`, `SettingsView.swift`
   - ViewModels: `GameViewModel.swift`, `SettingsViewModel.swift`
   - Services: `AudioService.swift`, `NetworkService.swift`
   - Protocols: `AudioServiceProtocol.swift` or just `AudioService.swift`

2. **Dependency Management**:
   - Inject dependencies via initializers
   - Use protocols for service dependencies
   - Make dependencies explicit in type signatures

3. **State Management**:
   - Use `@State` for local view state
   - Use `@Published` (or plain vars with `@Observable`) in ViewModels
   - Use `@StateObject` to create ViewModels in views
   - Use `@ObservedObject` for passed-in ViewModels

4. **Keep Aggregates Cohesive**:
   - Related View + ViewModel should share a base name
   - Protocol + Implementation should share a service name
   - Keep related files in the same directory when possible

## Troubleshooting

If the model seems out of sync:
```bash
swift-ddd update
```

If aggregates aren't grouping correctly:
- Check file naming matches conventions
- Verify files conform to expected patterns (`: View`, `: ObservableObject`, etc.)
- Check files are actual `.swift` files

If Claude isn't using MCP tools:
- Explicitly ask: "Use the swift-ddd tools to..."
- Restart Claude Code if tools aren't available
- Check MCP server configuration in Claude desktop config
