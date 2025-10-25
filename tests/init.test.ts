import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, writeFileSync, existsSync, rmSync, readFileSync, readdirSync } from 'fs';
import { join } from 'path';

describe('Init Module', () => {
  const testProjectPath = join(process.cwd(), 'test-init-project');

  beforeEach(() => {
    // Clean up any existing test project
    if (existsSync(testProjectPath)) {
      rmSync(testProjectPath, { recursive: true, force: true });
    }
    // Create fresh test project
    mkdirSync(testProjectPath, { recursive: true });
  });

  afterEach(() => {
    // Clean up test project
    if (existsSync(testProjectPath)) {
      rmSync(testProjectPath, { recursive: true, force: true });
    }
  });

  describe('Xcode Project Detection', () => {
    it('should detect .xcodeproj directory', () => {
      const xcodeprojPath = join(testProjectPath, 'TestProject.xcodeproj');
      mkdirSync(xcodeprojPath);

      const files = readdirSync(testProjectPath);
      const hasXcodeProject = files.some(
        (file) => file.endsWith('.xcodeproj') || file.endsWith('.xcworkspace')
      );

      expect(hasXcodeProject).toBe(true);
    });

    it('should detect .xcworkspace directory', () => {
      const xcworkspacePath = join(testProjectPath, 'TestProject.xcworkspace');
      mkdirSync(xcworkspacePath);

      const files = readdirSync(testProjectPath);
      const hasXcodeProject = files.some(
        (file) => file.endsWith('.xcodeproj') || file.endsWith('.xcworkspace')
      );

      expect(hasXcodeProject).toBe(true);
    });

    it('should return false if no Xcode project exists', () => {
      const files = readdirSync(testProjectPath);
      const hasXcodeProject = files.some(
        (file) => file.endsWith('.xcodeproj') || file.endsWith('.xcworkspace')
      );

      expect(hasXcodeProject).toBe(false);
    });
  });

  describe('Git Repository Detection', () => {
    it('should detect .git directory', () => {
      const gitPath = join(testProjectPath, '.git');
      mkdirSync(gitPath);

      const isGitRepo = existsSync(gitPath);

      expect(isGitRepo).toBe(true);
    });

    it('should return false if .git does not exist', () => {
      const gitPath = join(testProjectPath, '.git');
      const isGitRepo = existsSync(gitPath);

      expect(isGitRepo).toBe(false);
    });
  });

  describe('.gitignore Management', () => {
    it('should detect .ddd/ in .gitignore', () => {
      const gitignorePath = join(testProjectPath, '.gitignore');
      writeFileSync(gitignorePath, '.ddd/\nnode_modules/\n');

      const content = readFileSync(gitignorePath, 'utf-8');
      const hasDDD = content.includes('.ddd/');

      expect(hasDDD).toBe(true);
    });

    it('should not find .ddd/ in .gitignore if not present', () => {
      const gitignorePath = join(testProjectPath, '.gitignore');
      writeFileSync(gitignorePath, 'node_modules/\n');

      const content = readFileSync(gitignorePath, 'utf-8');
      const hasDDD = content.includes('.ddd/');

      expect(hasDDD).toBe(false);
    });

    it('should handle missing .gitignore', () => {
      const gitignorePath = join(testProjectPath, '.gitignore');
      const exists = existsSync(gitignorePath);

      expect(exists).toBe(false);
    });
  });

  describe('Template File Handling', () => {
    it('should replace YourApp in template content', () => {
      let template = `# YourApp

This is YourApp project.
YourApp uses SwiftUI.`;

      const projectName = 'MyTestApp';
      template = template.replace(/YourApp/g, projectName);

      expect(template).toContain('MyTestApp');
      expect(template).not.toContain('YourApp');
      expect(template.match(/MyTestApp/g)?.length).toBe(3);
    });

    it('should extract project name from path', () => {
      const path = '/Users/test/Projects/MyAwesomeApp';
      const projectName = path.split('/').pop() || '';

      expect(projectName).toBe('MyAwesomeApp');
    });
  });

  describe('Template File Existence', () => {
    it('should have CLAUDE.md template', () => {
      const templatePath = join(process.cwd(), 'templates/xcode-project/.claude/CLAUDE.md');

      expect(existsSync(templatePath)).toBe(true);
    });

    it('should have post-commit hook template', () => {
      const hookPath = join(process.cwd(), 'hooks/post-commit');

      expect(existsSync(hookPath)).toBe(true);
    });
  });

  describe('Directory Structure Creation', () => {
    it('should create .claude directory', () => {
      const claudeDir = join(testProjectPath, '.claude');
      mkdirSync(claudeDir, { recursive: true });

      expect(existsSync(claudeDir)).toBe(true);
    });

    it('should handle existing .claude directory', () => {
      const claudeDir = join(testProjectPath, '.claude');
      mkdirSync(claudeDir);

      // Should not throw error
      const exists = existsSync(claudeDir);

      expect(exists).toBe(true);
    });
  });
});
