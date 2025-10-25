import type {
  ProjectModel,
  Aggregate,
  ScreenAggregate,
  ServiceAggregate,
  ModelAggregate,
} from '../model/types.js';

/**
 * Represents changes between two models
 */
export interface ModelDiff {
  added: Aggregate[];
  modified: AggregateChange[];
  removed: Aggregate[];
}

/**
 * Represents a change to an aggregate
 */
export interface AggregateChange {
  aggregate: Aggregate;
  changes: string[];
}

/**
 * Compare two aggregates and return list of changes
 */
function compareAggregates(oldAgg: Aggregate, newAgg: Aggregate): string[] {
  const changes: string[] = [];

  // Compare files
  const oldFiles = new Set(oldAgg.files);
  const newFiles = new Set(newAgg.files);

  for (const file of newFiles) {
    if (!oldFiles.has(file)) {
      changes.push(`Added file: ${file}`);
    }
  }

  for (const file of oldFiles) {
    if (!newFiles.has(file)) {
      changes.push(`Removed file: ${file}`);
    }
  }

  // Compare dependencies
  const oldDeps = new Set(oldAgg.dependencies);
  const newDeps = new Set(newAgg.dependencies);

  for (const dep of newDeps) {
    if (!oldDeps.has(dep)) {
      changes.push(`Added dependency: ${dep}`);
    }
  }

  for (const dep of oldDeps) {
    if (!newDeps.has(dep)) {
      changes.push(`Removed dependency: ${dep}`);
    }
  }

  // Compare type-specific properties
  if (oldAgg.type === 'Screen' && newAgg.type === 'Screen') {
    const oldScreen = oldAgg as ScreenAggregate;
    const newScreen = newAgg as ScreenAggregate;
    const oldStateCount = oldScreen.state.length;
    const newStateCount = newScreen.state.length;

    if (oldStateCount !== newStateCount) {
      changes.push(`State properties changed: ${oldStateCount} → ${newStateCount}`);
    }
  }

  if (oldAgg.type === 'Service' && newAgg.type === 'Service') {
    const oldService = oldAgg as ServiceAggregate;
    const newService = newAgg as ServiceAggregate;
    const oldMethodCount = oldService.methods.length;
    const newMethodCount = newService.methods.length;

    if (oldMethodCount !== newMethodCount) {
      changes.push(`Methods changed: ${oldMethodCount} → ${newMethodCount}`);
    }
  }

  if (oldAgg.type === 'Model' && newAgg.type === 'Model') {
    const oldModel = oldAgg as ModelAggregate;
    const newModel = newAgg as ModelAggregate;
    const oldPropCount = oldModel.properties.length;
    const newPropCount = newModel.properties.length;

    if (oldPropCount !== newPropCount) {
      changes.push(`Properties changed: ${oldPropCount} → ${newPropCount}`);
    }
  }

  return changes;
}

/**
 * Create a unique key for an aggregate
 */
function aggregateKey(aggregate: Aggregate): string {
  return `${aggregate.type}:${aggregate.name}`;
}

/**
 * Compute the difference between two project models
 * @param oldModel The previous model (can be null for initial model)
 * @param newModel The new model
 * @returns ModelDiff describing changes
 */
export function diffModels(oldModel: ProjectModel | null, newModel: ProjectModel): ModelDiff {
  const diff: ModelDiff = {
    added: [],
    modified: [],
    removed: [],
  };

  // If no old model, everything is new
  if (!oldModel) {
    diff.added = [...newModel.aggregates];
    return diff;
  }

  // Create maps for efficient lookup
  const oldMap = new Map<string, Aggregate>();
  for (const agg of oldModel.aggregates) {
    oldMap.set(aggregateKey(agg), agg);
  }

  const newMap = new Map<string, Aggregate>();
  for (const agg of newModel.aggregates) {
    newMap.set(aggregateKey(agg), agg);
  }

  // Find added and modified aggregates
  for (const [key, newAgg] of newMap) {
    const oldAgg = oldMap.get(key);

    if (!oldAgg) {
      // New aggregate
      diff.added.push(newAgg);
    } else {
      // Check for modifications
      const changes = compareAggregates(oldAgg, newAgg);

      if (changes.length > 0) {
        diff.modified.push({
          aggregate: newAgg,
          changes,
        });
      }
    }
  }

  // Find removed aggregates
  for (const [key, oldAgg] of oldMap) {
    if (!newMap.has(key)) {
      diff.removed.push(oldAgg);
    }
  }

  return diff;
}

/**
 * Check if a diff represents any changes
 */
export function hasChanges(diff: ModelDiff): boolean {
  return diff.added.length > 0 || diff.modified.length > 0 || diff.removed.length > 0;
}
