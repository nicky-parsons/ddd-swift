#!/bin/bash

# Swift DDD MCP - Xcode Project Setup Script
# This script sets up a Swift/iOS project to work with Swift DDD MCP and Claude Code

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Helper functions
print_header() {
    echo -e "\n${BLUE}===================================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}===================================================${NC}\n"
}

print_success() {
    echo -e "${GREEN}✓${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC}  $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

print_info() {
    echo -e "${BLUE}ℹ${NC}  $1"
}

# Get project directory
if [ -z "$1" ]; then
    PROJECT_DIR="$(pwd)"
    print_info "No path provided, using current directory: $PROJECT_DIR"
else
    PROJECT_DIR="$1"
    print_info "Using provided path: $PROJECT_DIR"
fi

# Check if directory exists
if [ ! -d "$PROJECT_DIR" ]; then
    print_error "Directory does not exist: $PROJECT_DIR"
    exit 1
fi

cd "$PROJECT_DIR"

print_header "Swift DDD MCP - Xcode Project Setup"

# Check if .xcodeproj or .xcworkspace exists
if ! ls *.xcodeproj >/dev/null 2>&1 && ! ls *.xcworkspace >/dev/null 2>&1; then
    print_warning "No .xcodeproj or .xcworkspace found in this directory"
    echo "Are you sure this is an Xcode project directory? (y/N)"
    read -r response
    if [[ ! "$response" =~ ^[Yy]$ ]]; then
        print_error "Aborting setup"
        exit 1
    fi
fi

# 1. Create .claude directory
print_header "Step 1: Creating .claude directory"

if [ -d ".claude" ]; then
    print_warning ".claude directory already exists"
    echo "Overwrite existing files? (y/N)"
    read -r response
    if [[ ! "$response" =~ ^[Yy]$ ]]; then
        print_info "Skipping .claude setup"
    else
        SETUP_CLAUDE=true
    fi
else
    mkdir -p .claude
    print_success "Created .claude directory"
    SETUP_CLAUDE=true
fi

# 2. Copy CLAUDE.md template
if [ "$SETUP_CLAUDE" = true ]; then
    print_header "Step 2: Setting up CLAUDE.md"

    # Find the swift-ddd-mcp installation
    SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
    TEMPLATE_DIR="$SCRIPT_DIR/../templates/xcode-project/.claude"

    if [ -f "$TEMPLATE_DIR/CLAUDE.md" ]; then
        cp "$TEMPLATE_DIR/CLAUDE.md" .claude/CLAUDE.md

        # Prompt for project name
        PROJECT_NAME=$(basename "$PROJECT_DIR")
        echo "What is your project name? (default: $PROJECT_NAME)"
        read -r custom_name
        if [ -n "$custom_name" ]; then
            PROJECT_NAME="$custom_name"
        fi

        # Replace YourApp with actual project name
        if [[ "$OSTYPE" == "darwin"* ]]; then
            sed -i '' "s/YourApp/$PROJECT_NAME/g" .claude/CLAUDE.md
        else
            sed -i "s/YourApp/$PROJECT_NAME/g" .claude/CLAUDE.md
        fi

        print_success "Created .claude/CLAUDE.md with project name: $PROJECT_NAME"
    else
        print_warning "Template not found at $TEMPLATE_DIR/CLAUDE.md"
        print_info "You'll need to create .claude/CLAUDE.md manually"
    fi
fi

# 3. Add .swift-ddd to .gitignore
print_header "Step 3: Updating .gitignore"

if [ -f ".gitignore" ]; then
    if grep -q "\.swift-ddd/" .gitignore; then
        print_info ".swift-ddd already in .gitignore"
    else
        echo "" >> .gitignore
        echo "# Swift DDD MCP generated files" >> .gitignore
        echo ".swift-ddd/" >> .gitignore
        print_success "Added .swift-ddd/ to .gitignore"
    fi
else
    echo ".swift-ddd/" > .gitignore
    print_success "Created .gitignore with .swift-ddd/"
fi

# 4. Check for git repository
print_header "Step 4: Checking git setup"

if [ -d ".git" ]; then
    print_success "Git repository found"

    # Offer to install git hook
    echo "Install git post-commit hook to auto-update model? (Y/n)"
    read -r response
    if [[ ! "$response" =~ ^[Nn]$ ]]; then
        HOOKS_DIR="$SCRIPT_DIR/../hooks"

        if [ -f "$HOOKS_DIR/post-commit" ]; then
            cp "$HOOKS_DIR/post-commit" .git/hooks/post-commit
            chmod +x .git/hooks/post-commit
            print_success "Installed post-commit hook"
        else
            print_warning "post-commit hook template not found"
            print_info "You can manually copy it from swift-ddd-mcp/hooks/post-commit"
        fi
    else
        print_info "Skipping git hook installation"
    fi
else
    print_warning "Not a git repository"
    echo "Initialize git repository? (y/N)"
    read -r response
    if [[ "$response" =~ ^[Yy]$ ]]; then
        git init
        print_success "Initialized git repository"
    else
        print_info "Skipping git initialization"
    fi
fi

# 5. Check for swift-ddd command
print_header "Step 5: Checking swift-ddd installation"

if command -v swift-ddd >/dev/null 2>&1; then
    print_success "swift-ddd command found"
    SWIFT_DDD_CMD="swift-ddd"
elif command -v pnpm >/dev/null 2>&1; then
    print_warning "swift-ddd not in PATH, will use pnpm exec"
    SWIFT_DDD_CMD="pnpm exec swift-ddd"
else
    print_error "swift-ddd not found and pnpm not available"
    print_info "Please install swift-ddd-mcp first"
    exit 1
fi

# 6. Generate initial model
print_header "Step 6: Generating initial model"

echo "Generate initial Swift DDD model? (Y/n)"
read -r response
if [[ ! "$response" =~ ^[Nn]$ ]]; then
    $SWIFT_DDD_CMD update
    print_success "Model generated"

    if [ -f ".swift-ddd/model.json" ]; then
        AGGREGATE_COUNT=$(grep -o '"type":' .swift-ddd/model.json | wc -l)
        print_info "Found $AGGREGATE_COUNT aggregate(s) in your project"
    fi
else
    print_info "Skipping model generation"
fi

# 7. Summary and next steps
print_header "Setup Complete!"

echo -e "${GREEN}Your project is now configured for Swift DDD MCP!${NC}\n"

echo "What was set up:"
print_success ".claude/CLAUDE.md created with project instructions"
print_success ".swift-ddd/ added to .gitignore"
if [ -f ".git/hooks/post-commit" ]; then
    print_success "Git post-commit hook installed"
fi
if [ -f ".swift-ddd/model.json" ]; then
    print_success "Initial model generated"
fi

echo -e "\n${YELLOW}Next steps:${NC}"
echo "  1. Configure Claude Code to use swift-ddd MCP server"
echo "     Edit: ~/Library/Application Support/Claude/claude_desktop_config.json"
echo "     Add:"
echo '     "swift-ddd": {'
echo '       "command": "swift-ddd",'
echo '       "args": ["serve"]'
echo '     }'
echo ""
echo "  2. Restart Claude Code"
echo ""
echo "  3. Open this project in Claude Code"
echo ""
echo "  4. Ask Claude to explore your project using swift-ddd tools!"
echo ""

print_info "See USAGE.md for detailed usage instructions"
print_info "See README.md for technical documentation"

echo ""
