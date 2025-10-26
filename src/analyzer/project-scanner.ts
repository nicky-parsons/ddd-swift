import * as fs from 'fs';
import * as path from 'path';
import { analyzeSwiftFile, type FileAnalysis } from './swift-parser.js';
import { getClassifier } from './ai-classifier.js';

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
 * Scan a Swift project and analyze all Swift files using AI classification
 * @param projectPath Root path of the Swift project
 * @returns Promise of Array of FileAnalysis results for all Swift files
 */
export async function scanProject(projectPath: string): Promise<FileAnalysis[]> {
  const swiftFiles = findSwiftFiles(projectPath);
  const analyses: FileAnalysis[] = [];
  const classifier = getClassifier();

  console.log(`[INFO] Found ${swiftFiles.length} Swift files to analyze`);

  // Process files in batches to avoid overwhelming the system
  const BATCH_SIZE = 5;
  const totalBatches = Math.ceil(swiftFiles.length / BATCH_SIZE);

  for (let i = 0; i < swiftFiles.length; i += BATCH_SIZE) {
    const batchNumber = Math.floor(i / BATCH_SIZE) + 1;
    const batch = swiftFiles.slice(i, i + BATCH_SIZE);

    console.log(
      `[INFO] Analyzing batch ${batchNumber}/${totalBatches} (${batch.length} files)...`,
    );

    const batchPromises = batch.map((filePath) => analyzeSwiftFile(filePath, classifier));

    const batchResults = await Promise.all(batchPromises);

    for (const analysis of batchResults) {
      if (analysis !== null) {
        analyses.push(analysis);
      }
    }

    console.log(`[INFO] Completed ${analyses.length}/${swiftFiles.length} files`);
  }

  return analyses;
}
