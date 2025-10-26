#!/usr/bin/env node

import { updateModel } from './agent/update-model.js';
import { initProject } from './init/index.js';

/**
 * Initialize a new Xcode project with DDD Swift
 */
async function initCommand(projectPath: string = process.cwd()): Promise<void> {
  await initProject(projectPath);
}

/**
 * Analyze a Swift project and update the model
 * @param projectPath Path to the Swift project
 */
async function analyzeCommand(projectPath: string = process.cwd()): Promise<void> {
  await updateModel(projectPath);
}

/**
 * Start the MCP server
 */
async function serveCommand(): Promise<void> {
  // Import and run server (dynamic import to avoid loading if not needed)
  await import('./server.js');
  // Server starts itself when imported
}

/**
 * Display help message
 */
function showHelp(): void {
  console.log(`
DDD Swift - Domain-Driven Design Model Context Protocol for Swift

Usage:
  ddd-swift init [path]        Initialize DDD Swift for an Xcode project
  ddd-swift analyze [path]     Analyze Swift project and update model
  ddd-swift serve              Start MCP server
  ddd-swift help               Show this help message

Commands:
  init [path]     Set up DDD Swift for a new or existing Xcode project
                  - Creates .claude/CLAUDE.md with project instructions
                  - Adds .ddd/ to .gitignore
                  - Optionally installs git hook for auto-updates
                  - Generates initial model
                  Default path: current directory

  analyze [path]  Scan Swift files, build aggregates, and save model
                  Uses AI-powered classification via Claude Agent SDK
                  Default path: current directory

  serve           Start the MCP server using stdio transport
                  Reads model from current directory

Examples:
  npx ddd-swift init                      # Set up current directory
  npx ddd-swift init /path/to/MyApp       # Set up specific project
  npx ddd-swift analyze                   # Analyze current project with AI
  npx ddd-swift analyze /path/to/project  # Analyze specific project
  npx ddd-swift serve                     # Start MCP server

  ddd-swift init                          # If installed globally
  ddd-swift analyze
  ddd-swift serve
`);
}

/**
 * Main CLI entry point
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0] || 'help';

  try {
    switch (command) {
      case 'init': {
        const projectPath = args[1] || process.cwd();
        await initCommand(projectPath);
        break;
      }

      case 'analyze':
      case 'update': {
        // Support both 'analyze' and 'update' commands
        const projectPath = args[1] || process.cwd();
        await analyzeCommand(projectPath);
        break;
      }

      case 'serve': {
        await serveCommand();
        break;
      }

      case 'help':
      case '--help':
      case '-h':
        showHelp();
        break;

      default:
        console.error(`Unknown command: ${command}`);
        showHelp();
        process.exit(1);
    }
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

// Run CLI
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
