import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { readdir, copyFile, chmod, appendFile } from 'fs/promises';
import { join, basename } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { createInterface } from 'readline';
import { updateModel } from '../agent/update-model.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// ANSI color codes
const colors = {
  red: '\x1b[0;31m',
  green: '\x1b[0;32m',
  yellow: '\x1b[1;33m',
  blue: '\x1b[0;34m',
  reset: '\x1b[0m',
};

/**
 * Print functions for colored output
 */
function printHeader(message: string): void {
  console.log(`\n${colors.blue}===================================================${colors.reset}`);
  console.log(`${colors.blue}${message}${colors.reset}`);
  console.log(`${colors.blue}===================================================${colors.reset}\n`);
}

function printSuccess(message: string): void {
  console.log(`${colors.green}✓${colors.reset} ${message}`);
}

function printWarning(message: string): void {
  console.log(`${colors.yellow}⚠${colors.reset}  ${message}`);
}

function printError(message: string): void {
  console.log(`${colors.red}✗${colors.reset} ${message}`);
}

function printInfo(message: string): void {
  console.log(`${colors.blue}ℹ${colors.reset}  ${message}`);
}

/**
 * Prompt user for yes/no answer
 */
async function promptYesNo(question: string, defaultYes = true): Promise<boolean> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    const prompt = defaultYes ? '(Y/n)' : '(y/N)';
    rl.question(`${question} ${prompt} `, (answer) => {
      rl.close();
      const normalized = answer.trim().toLowerCase();

      if (normalized === '') {
        resolve(defaultYes);
      } else {
        resolve(normalized === 'y' || normalized === 'yes');
      }
    });
  });
}

/**
 * Prompt user for text input
 */
async function promptText(question: string, defaultValue?: string): Promise<string> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    const prompt = defaultValue ? `${question} (default: ${defaultValue}) ` : `${question} `;
    rl.question(prompt, (answer) => {
      rl.close();
      const trimmed = answer.trim();
      resolve(trimmed || defaultValue || '');
    });
  });
}

/**
 * Check if directory contains an Xcode project
 */
async function isXcodeProject(projectPath: string): Promise<boolean> {
  try {
    const files = await readdir(projectPath);
    return files.some((file) => file.endsWith('.xcodeproj') || file.endsWith('.xcworkspace'));
  } catch {
    return false;
  }
}

/**
 * Check if directory is a git repository
 */
function isGitRepository(projectPath: string): boolean {
  return existsSync(join(projectPath, '.git'));
}

/**
 * Initialize DDD Swift for an Xcode project
 */
export async function initProject(projectPath: string): Promise<void> {
  printHeader('Swift DDD MCP - Xcode Project Setup');

  // Check if directory exists
  if (!existsSync(projectPath)) {
    printError(`Directory does not exist: ${projectPath}`);
    process.exit(1);
  }

  // Check if it's an Xcode project
  const hasXcodeProject = await isXcodeProject(projectPath);
  if (!hasXcodeProject) {
    printWarning('No .xcodeproj or .xcworkspace found in this directory');
    const proceed = await promptYesNo('Are you sure this is an Xcode project directory?', false);
    if (!proceed) {
      printError('Aborting setup');
      process.exit(1);
    }
  }

  // Step 1: Create .claude directory
  printHeader('Step 1: Creating .claude directory');

  const claudeDir = join(projectPath, '.claude');
  let setupClaude = true;

  if (existsSync(claudeDir)) {
    printWarning('.claude directory already exists');
    setupClaude = await promptYesNo('Overwrite existing files?', false);
    if (!setupClaude) {
      printInfo('Skipping .claude setup');
    }
  } else {
    mkdirSync(claudeDir, { recursive: true });
    printSuccess('Created .claude directory');
  }

  // Step 2: Copy CLAUDE.md template
  if (setupClaude) {
    printHeader('Step 2: Setting up CLAUDE.md');

    const templatePath = join(__dirname, '../../templates/xcode-project/.claude/CLAUDE.md');

    if (existsSync(templatePath)) {
      let template = readFileSync(templatePath, 'utf-8');

      // Prompt for project name
      const defaultProjectName = basename(projectPath);
      const projectName = await promptText('What is your project name?', defaultProjectName);

      // Replace YourApp with actual project name
      template = template.replace(/YourApp/g, projectName);

      writeFileSync(join(claudeDir, 'CLAUDE.md'), template);
      printSuccess(`Created .claude/CLAUDE.md with project name: ${projectName}`);
    } else {
      printWarning('Template not found');
      printInfo("You'll need to create .claude/CLAUDE.md manually");
    }
  }

  // Step 3: Add .ddd to .gitignore
  printHeader('Step 3: Updating .gitignore');

  const gitignorePath = join(projectPath, '.gitignore');

  if (existsSync(gitignorePath)) {
    const gitignoreContent = readFileSync(gitignorePath, 'utf-8');
    if (gitignoreContent.includes('.ddd/')) {
      printInfo('.ddd already in .gitignore');
    } else {
      await appendFile(gitignorePath, '\n# Swift DDD MCP generated files\n.ddd/\n');
      printSuccess('Added .ddd/ to .gitignore');
    }
  } else {
    writeFileSync(gitignorePath, '.ddd/\n');
    printSuccess('Created .gitignore with .ddd/');
  }

  // Step 4: Check for git repository
  printHeader('Step 4: Checking git setup');

  if (isGitRepository(projectPath)) {
    printSuccess('Git repository found');

    // Offer to install git hook
    const installHook = await promptYesNo(
      'Install git post-commit hook to auto-update model?',
      true
    );

    if (installHook) {
      const hookSource = join(__dirname, '../../hooks/post-commit');
      const hookDest = join(projectPath, '.git/hooks/post-commit');

      if (existsSync(hookSource)) {
        await copyFile(hookSource, hookDest);
        await chmod(hookDest, 0o755);
        printSuccess('Installed post-commit hook');
      } else {
        printWarning('post-commit hook template not found');
        printInfo('You can manually copy it from ddd-swift/hooks/post-commit');
      }
    } else {
      printInfo('Skipping git hook installation');
    }
  } else {
    printWarning('Not a git repository');
    const initGit = await promptYesNo('Initialize git repository?', false);

    if (initGit) {
      const { execSync } = await import('child_process');
      execSync('git init', { cwd: projectPath });
      printSuccess('Initialized git repository');
    } else {
      printInfo('Skipping git initialization');
    }
  }

  // Step 5: Generate initial model
  printHeader('Step 5: Generating initial model');

  const generateModel = await promptYesNo('Generate initial Swift DDD model?', true);

  if (generateModel) {
    updateModel(projectPath);
    printSuccess('Model generated');

    const modelPath = join(projectPath, '.ddd/model.json');
    if (existsSync(modelPath)) {
      const modelContent = readFileSync(modelPath, 'utf-8');
      const matches = modelContent.match(/"type":/g);
      const aggregateCount = matches ? matches.length : 0;
      printInfo(`Found ${aggregateCount} aggregate(s) in your project`);
    }
  } else {
    printInfo('Skipping model generation');
  }

  // Summary and next steps
  printHeader('Setup Complete!');

  console.log(`${colors.green}Your project is now configured for Swift DDD MCP!${colors.reset}\n`);

  console.log('What was set up:');
  if (setupClaude) {
    printSuccess('.claude/CLAUDE.md created with project instructions');
  }
  printSuccess('.ddd/ added to .gitignore');
  if (existsSync(join(projectPath, '.git/hooks/post-commit'))) {
    printSuccess('Git post-commit hook installed');
  }
  if (existsSync(join(projectPath, '.ddd/model.json'))) {
    printSuccess('Initial model generated');
  }

  console.log(`\n${colors.yellow}Next steps:${colors.reset}`);
  console.log('  1. Configure Claude Code to use ddd-swift MCP server');
  console.log('     Edit: ~/Library/Application Support/Claude/claude_desktop_config.json');
  console.log('     Add:');
  console.log('     "ddd-swift": {');
  console.log('       "command": "npx",');
  console.log('       "args": ["ddd-swift", "serve"]');
  console.log('     }');
  console.log('');
  console.log('  2. Restart Claude Code');
  console.log('');
  console.log('  3. Open this project in Claude Code');
  console.log('');
  console.log('  4. Ask Claude to explore your project using ddd-swift tools!');
  console.log('');

  printInfo('See USAGE.md for detailed usage instructions');
  printInfo('See README.md for technical documentation');

  console.log('');
}
