import * as fs from 'fs';
import * as path from 'path';
import { analyzeSwiftFile, type FileAnalysis } from './swift-parser.js';

/**
 * Recursively find all Swift files in a directory
 * @param dirPath Directory to search
 * @param swiftFiles Accumulator for found Swift files
 * @returns Array of Swift file paths
 */
function findSwiftFiles(dirPath: string, swiftFiles: string[] = []): string[] {
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);

      // Skip common directories that shouldn't be scanned
      if (entry.isDirectory()) {
        const skipDirs = [
          'node_modules',
          '.git',
          '.build',
          'build',
          'DerivedData',
          '.swift-ddd',
          'Pods',
          'Carthage',
        ];

        if (!skipDirs.includes(entry.name)) {
          findSwiftFiles(fullPath, swiftFiles);
        }
      } else if (entry.isFile() && entry.name.endsWith('.swift')) {
        swiftFiles.push(fullPath);
      }
    }

    return swiftFiles;
  } catch (error) {
    console.error(`Error reading directory ${dirPath}:`, error);
    return swiftFiles;
  }
}

/**
 * Scan a Swift project and analyze all Swift files
 * @param projectPath Root path of the Swift project
 * @returns Array of FileAnalysis results for all Swift files
 */
export function scanProject(projectPath: string): FileAnalysis[] {
  const swiftFiles = findSwiftFiles(projectPath);
  const analyses: FileAnalysis[] = [];

  for (const filePath of swiftFiles) {
    const analysis = analyzeSwiftFile(filePath);

    if (analysis !== null) {
      analyses.push(analysis);
    }
  }

  return analyses;
}
