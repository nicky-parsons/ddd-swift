#!/usr/bin/env node

import { updateModel } from './agent/update-model.js';

/**
 * Analyze a Swift project and update the model
 */
function analyzeCommand(projectPath: string = process.cwd()): void {
  updateModel(projectPath);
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
Swift DDD MCP - Domain-Driven Design Model Context Protocol for Swift

Usage:
  swift-ddd analyze [path]    Analyze Swift project and update model
  swift-ddd serve              Start MCP server
  swift-ddd help               Show this help message

Commands:
  analyze [path]  Scan Swift files, build aggregates, and save model
                  Default path: current directory

  serve           Start the MCP server using stdio transport
                  Reads model from current directory

Examples:
  swift-ddd analyze
  swift-ddd analyze /path/to/swift/project
  swift-ddd serve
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
      case 'analyze':
      case 'update': {
        // Support both 'analyze' and 'update' commands
        const projectPath = args[1] || process.cwd();
        analyzeCommand(projectPath);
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
