import { scanProject } from '../analyzer/project-scanner.js';
import { buildAggregates } from '../analyzer/aggregate-builder.js';
import { loadModel, saveModel } from '../model/storage.js';
import { diffModels, hasChanges } from './diff.js';
import * as logger from '../utils/logger.js';
import type { ProjectModel } from '../model/types.js';

/**
 * Update the project model by scanning Swift files and building aggregates
 * @param projectPath Root path of the Swift project
 */
export function updateModel(projectPath: string): void {
  logger.info(`Scanning Swift project at: ${projectPath}`);

  try {
    // Scan all Swift files
    const analyses = scanProject(projectPath);
    logger.info(`Found ${analyses.length} Swift files`);

    // Build aggregates
    const aggregates = buildAggregates(analyses);
    logger.info(`Built ${aggregates.length} aggregates`);

    // Load existing model
    const oldModel = loadModel(projectPath);

    // Create new model
    const newModel: ProjectModel = {
      aggregates,
      lastUpdated: new Date().toISOString(),
      projectPath,
    };

    // Compare with existing model
    const diff = diffModels(oldModel, newModel);

    if (!hasChanges(diff)) {
      // If there's no old model, we need to save the initial model even if empty
      if (!oldModel) {
        saveModel(projectPath, newModel);
        logger.success(`Initial model saved to ${projectPath}/.swift-ddd/model.json`);
      } else {
        logger.success('No changes detected');
      }
      return;
    }

    // Log changes
    logger.info('\nChanges detected:');

    if (diff.added.length > 0) {
      logger.success(`\nAdded (${diff.added.length}):`);
      for (const agg of diff.added) {
        logger.info(`  + ${agg.type}: ${agg.name}`);
        logger.info(`    Files: ${agg.files.join(', ')}`);
      }
    }

    if (diff.modified.length > 0) {
      logger.success(`\nModified (${diff.modified.length}):`);
      for (const change of diff.modified) {
        logger.info(`  ~ ${change.aggregate.type}: ${change.aggregate.name}`);
        for (const c of change.changes) {
          logger.info(`    - ${c}`);
        }
      }
    }

    if (diff.removed.length > 0) {
      logger.warn(`\nRemoved (${diff.removed.length}):`);
      for (const agg of diff.removed) {
        logger.info(`  - ${agg.type}: ${agg.name}`);
      }
    }

    // Save updated model
    saveModel(projectPath, newModel);
    logger.success(`\nModel saved to ${projectPath}/.swift-ddd/model.json`);

    // Print summary
    const screenCount = aggregates.filter((a) => a.type === 'Screen').length;
    const serviceCount = aggregates.filter((a) => a.type === 'Service').length;
    const modelCount = aggregates.filter((a) => a.type === 'Model').length;

    logger.info('\nCurrent totals:');
    logger.info(`  Screens: ${screenCount}`);
    logger.info(`  Services: ${serviceCount}`);
    logger.info(`  Models: ${modelCount}`);
    logger.info(`  Total: ${aggregates.length} aggregates`);
  } catch (error) {
    logger.error('Error updating model:', error);
    throw error;
  }
}
