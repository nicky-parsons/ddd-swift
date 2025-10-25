import type { FileAnalysis } from './swift-parser.js';
import type {
  Aggregate,
  ScreenAggregate,
  ServiceAggregate,
  ModelAggregate,
  StateProperty,
  ServiceMethod,
  ModelProperty,
} from '../model/types.js';

/**
 * Extract base name from file name (remove View/ViewModel/Service suffixes)
 * @param name The type name
 * @returns Base name without common suffixes
 */
function extractBaseName(name: string): string {
  return name
    .replace(/View$/, '')
    .replace(/ViewModel$/, '')
    .replace(/Service(?:Protocol)?$/, '')
    .replace(/Protocol$/, '');
}

/**
 * Group file analyses by their base names
 * @param analyses Array of file analyses
 * @returns Map of base names to related file analyses
 */
function groupByBaseName(analyses: FileAnalysis[]): Map<string, FileAnalysis[]> {
  const groups = new Map<string, FileAnalysis[]>();

  for (const analysis of analyses) {
    const baseName = extractBaseName(analysis.name);

    if (!groups.has(baseName)) {
      groups.set(baseName, []);
    }

    groups.get(baseName)!.push(analysis);
  }

  return groups;
}

/**
 * Build a ScreenAggregate from related View and ViewModel files
 * @param baseName Base name of the screen
 * @param files Related file analyses
 * @returns ScreenAggregate
 */
function buildScreenAggregate(baseName: string, files: FileAnalysis[]): ScreenAggregate {
  const viewFile = files.find((f) => f.fileType === 'View');
  const viewModelFile = files.find((f) => f.fileType === 'ViewModel');

  const filePaths = files.map((f) => f.path);
  const dependencies = new Set<string>();
  const stateProperties: StateProperty[] = [];

  // Collect state properties from View
  if (viewFile) {
    for (const prop of viewFile.properties) {
      if (
        prop.propertyWrapper &&
        ['@State', '@StateObject', '@ObservedObject'].includes(prop.propertyWrapper)
      ) {
        stateProperties.push({
          name: prop.name,
          type: prop.type,
          propertyWrapper: prop.propertyWrapper as '@State' | '@StateObject' | '@ObservedObject',
        });
      }
    }

    // Add dependencies from View
    viewFile.dependencies.forEach((dep) => dependencies.add(dep));
  }

  // Collect state properties from ViewModel
  if (viewModelFile) {
    for (const prop of viewModelFile.properties) {
      if (prop.propertyWrapper && ['@Published', '@Observable'].includes(prop.propertyWrapper)) {
        stateProperties.push({
          name: prop.name,
          type: prop.type,
          propertyWrapper: prop.propertyWrapper as '@Published' | '@Observable',
        });
      }
    }

    // Add dependencies from ViewModel
    viewModelFile.dependencies.forEach((dep) => dependencies.add(dep));
  }

  return {
    type: 'Screen',
    name: baseName,
    files: filePaths,
    dependencies: Array.from(dependencies),
    metadata: {
      viewCount: viewFile ? 1 : 0,
      viewModelCount: viewModelFile ? 1 : 0,
    },
    view: viewFile?.path || '',
    viewModel: viewModelFile?.path,
    state: stateProperties,
  };
}

/**
 * Build a ServiceAggregate from service protocol and implementation
 * @param baseName Base name of the service
 * @param files Related file analyses
 * @returns ServiceAggregate
 */
function buildServiceAggregate(baseName: string, files: FileAnalysis[]): ServiceAggregate {
  const protocolFile = files.find((f) => f.protocols.length > 0);
  const implementationFile =
    files.find((f) => f.fileType === 'Service' && f.protocols.length === 0) || files[0];

  const filePaths = files.map((f) => f.path);
  const dependencies = new Set<string>();
  const methods: ServiceMethod[] = [];

  // Collect methods from protocol or implementation
  const sourceFile = protocolFile || implementationFile;
  if (sourceFile) {
    for (const method of sourceFile.methods) {
      methods.push({
        name: method.name,
        parameters: [], // Could be enhanced to parse parameters
        returnType: 'Void', // Could be enhanced to parse return type
        isAsync: method.isAsync,
      });
    }

    sourceFile.dependencies.forEach((dep) => dependencies.add(dep));
  }

  return {
    type: 'Service',
    name: baseName,
    files: filePaths,
    dependencies: Array.from(dependencies),
    metadata: {
      hasProtocol: !!protocolFile,
      methodCount: methods.length,
    },
    protocol: protocolFile?.path,
    implementation: implementationFile.path,
    methods,
  };
}

/**
 * Build a ModelAggregate from a model file
 * @param file File analysis for the model
 * @returns ModelAggregate
 */
function buildModelAggregate(file: FileAnalysis): ModelAggregate {
  const properties: ModelProperty[] = [];

  for (const prop of file.properties) {
    // Skip property wrappers in models
    if (!prop.propertyWrapper || prop.propertyWrapper === '@Observable') {
      properties.push({
        name: prop.name,
        type: prop.type,
        isOptional: prop.type.includes('?'),
        defaultValue: undefined,
      });
    }
  }

  return {
    type: 'Model',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: {
      propertyCount: properties.length,
      conformances: file.conformances,
    },
    properties,
    relationships: [], // Could be enhanced to detect relationships
    conformances: file.conformances,
  };
}

/**
 * Build aggregates from file analyses
 * @param analyses Array of FileAnalysis results
 * @returns Array of Aggregate objects
 */
export function buildAggregates(analyses: FileAnalysis[]): Aggregate[] {
  const aggregates: Aggregate[] = [];

  // Separate models from other files (models don't group)
  const models = analyses.filter((a) => a.fileType === 'Model');
  const nonModels = analyses.filter((a) => a.fileType !== 'Model' && a.fileType !== 'Unknown');

  // Group non-model files by base name
  const groups = groupByBaseName(nonModels);

  for (const [baseName, files] of groups) {
    const hasView = files.some((f) => f.fileType === 'View');
    const hasViewModel = files.some((f) => f.fileType === 'ViewModel');
    const hasService = files.some((f) => f.fileType === 'Service');

    if (hasView || hasViewModel) {
      // Build Screen aggregate
      aggregates.push(buildScreenAggregate(baseName, files));
    } else if (hasService) {
      // Build Service aggregate
      aggregates.push(buildServiceAggregate(baseName, files));
    }
  }

  // Build Model aggregates (one per model file)
  for (const modelFile of models) {
    aggregates.push(buildModelAggregate(modelFile));
  }

  return aggregates;
}
