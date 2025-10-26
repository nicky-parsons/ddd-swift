import type { FileAnalysis } from './swift-parser.js';
import type {
  Aggregate,
  ViewAggregate,
  ViewModelAggregate,
  ComponentAggregate,
  ServiceAggregate,
  ModelAggregate,
  ProtocolAggregate,
  RepositoryAggregate,
  ManagerAggregate,
  CoordinatorAggregate,
  ProviderAggregate,
  FactoryAggregate,
  AdapterAggregate,
  ExtensionAggregate,
  UtilityAggregate,
  ModifierAggregate,
  StyleAggregate,
  TestAggregate,
  MockAggregate,
  ScreenAggregate,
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
        parameters: method.parameters.map((p) => ({ name: p.name, type: p.type })),
        returnType: method.returnType,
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
 * Build a ViewAggregate from a file analysis
 */
function buildViewAggregate(file: FileAnalysis): ViewAggregate {
  const stateProperties: StateProperty[] = [];

  for (const prop of file.properties) {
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

  return {
    type: 'View',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports },
    summary: file.summary,
    viewModel: undefined, // Will be populated later through relationship analysis
    components: [], // Will be populated later through relationship analysis
    state: stateProperties,
  };
}

/**
 * Build a ViewModelAggregate from a file analysis
 */
function buildViewModelAggregate(file: FileAnalysis): ViewModelAggregate {
  const stateProperties: StateProperty[] = [];

  for (const prop of file.properties) {
    if (prop.propertyWrapper && ['@Published', '@Observable'].includes(prop.propertyWrapper)) {
      stateProperties.push({
        name: prop.name,
        type: prop.type,
        propertyWrapper: prop.propertyWrapper as '@Published' | '@Observable',
      });
    }
  }

  const methods: ServiceMethod[] = file.methods.map((m) => ({
    name: m.name,
    parameters: m.parameters.map((p) => ({ name: p.name, type: p.type })),
    returnType: m.returnType,
    isAsync: m.isAsync,
  }));

  return {
    type: 'ViewModel',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports },
    summary: file.summary,
    relatedViews: [], // Will be populated later through relationship analysis
    state: stateProperties,
    methods,
  };
}

/**
 * Build a ComponentAggregate from a file analysis
 */
function buildComponentAggregate(file: FileAnalysis): ComponentAggregate {
  const stateProperties: StateProperty[] = [];

  for (const prop of file.properties) {
    if (prop.propertyWrapper) {
      stateProperties.push({
        name: prop.name,
        type: prop.type,
        propertyWrapper: prop.propertyWrapper as StateProperty['propertyWrapper'],
      });
    }
  }

  return {
    type: 'Component',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports },
    summary: file.summary,
    usedInViews: [], // Will be populated later through relationship analysis
    state: stateProperties,
  };
}

/**
 * Build a ProtocolAggregate from a file analysis
 */
function buildProtocolAggregate(file: FileAnalysis): ProtocolAggregate {
  const methods: ServiceMethod[] = file.methods.map((m) => ({
    name: m.name,
    parameters: m.parameters.map((p) => ({ name: p.name, type: p.type })),
    returnType: m.returnType,
    isAsync: m.isAsync,
  }));

  return {
    type: 'Protocol',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports, protocols: file.protocols },
    methods,
    implementations: [], // Will be populated later through relationship analysis
  };
}

/**
 * Build a ServiceAggregate from a single file
 */
function buildServiceAggregateFromFile(file: FileAnalysis): ServiceAggregate {
  const methods: ServiceMethod[] = file.methods.map((m) => ({
    name: m.name,
    parameters: m.parameters.map((p) => ({ name: p.name, type: p.type })),
    returnType: m.returnType,
    isAsync: m.isAsync,
  }));

  return {
    type: 'Service',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports },
    summary: file.summary,
    protocol: undefined,
    implementation: file.path,
    methods,
  };
}

/**
 * Build a RepositoryAggregate from a file analysis
 */
function buildRepositoryAggregate(file: FileAnalysis): RepositoryAggregate {
  const methods: ServiceMethod[] = file.methods.map((m) => ({
    name: m.name,
    parameters: m.parameters.map((p) => ({ name: p.name, type: p.type })),
    returnType: m.returnType,
    isAsync: m.isAsync,
  }));

  // Detect data source from imports
  let dataSource: RepositoryAggregate['dataSource'] = 'Unknown';
  if (file.imports.includes('CoreData')) dataSource = 'CoreData';
  else if (file.imports.some((i) => i.includes('Network') || i.includes('URLSession')))
    dataSource = 'Network';
  else if (file.imports.some((i) => i.includes('Cache'))) dataSource = 'Cache';

  return {
    type: 'Repository',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports },
    summary: file.summary,
    protocol: undefined,
    methods,
    dataSource,
  };
}

/**
 * Build a ManagerAggregate from a file analysis
 */
function buildManagerAggregate(file: FileAnalysis): ManagerAggregate {
  const methods: ServiceMethod[] = file.methods.map((m) => ({
    name: m.name,
    parameters: m.parameters.map((p) => ({ name: p.name, type: p.type })),
    returnType: m.returnType,
    isAsync: m.isAsync,
  }));

  // Try to extract managed resource from name (e.g., NetworkManager -> Network)
  const managedResource = file.name.replace(/Manager$/, '');

  return {
    type: 'Manager',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports },
    summary: file.summary,
    managedResource,
    methods,
  };
}

/**
 * Build a CoordinatorAggregate from a file analysis
 */
function buildCoordinatorAggregate(file: FileAnalysis): CoordinatorAggregate {
  const methods: ServiceMethod[] = file.methods.map((m) => ({
    name: m.name,
    parameters: m.parameters.map((p) => ({ name: p.name, type: p.type })),
    returnType: m.returnType,
    isAsync: m.isAsync,
  }));

  return {
    type: 'Coordinator',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports },
    summary: file.summary,
    managedViews: [], // Will be populated later through relationship analysis
    methods,
  };
}

/**
 * Build a ProviderAggregate from a file analysis
 */
function buildProviderAggregate(file: FileAnalysis): ProviderAggregate {
  return {
    type: 'Provider',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports },
    summary: file.summary,
    providedDependencies: file.dependencies,
  };
}

/**
 * Build a FactoryAggregate from a file analysis
 */
function buildFactoryAggregate(file: FileAnalysis): FactoryAggregate {
  const methods: ServiceMethod[] = file.methods.map((m) => ({
    name: m.name,
    parameters: m.parameters.map((p) => ({ name: p.name, type: p.type })),
    returnType: m.returnType,
    isAsync: m.isAsync,
  }));

  // Extract created types from method return types (heuristic)
  const createdTypes = file.methods
    .filter((m) => m.name.startsWith('make') || m.name.startsWith('create'))
    .map((m) => m.name.replace(/^(make|create)/, ''));

  return {
    type: 'Factory',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports },
    summary: file.summary,
    createdTypes,
    methods,
  };
}

/**
 * Build an AdapterAggregate from a file analysis
 */
function buildAdapterAggregate(file: FileAnalysis): AdapterAggregate {
  const methods: ServiceMethod[] = file.methods.map((m) => ({
    name: m.name,
    parameters: m.parameters.map((p) => ({ name: p.name, type: p.type })),
    returnType: m.returnType,
    isAsync: m.isAsync,
  }));

  // Try to detect wrapped library from imports
  const wrappedLibrary = file.imports.find((i) => !i.match(/^(Foundation|SwiftUI|UIKit|Combine)$/)) || 'Unknown';

  return {
    type: 'Adapter',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports },
    summary: file.summary,
    wrappedLibrary,
    methods,
  };
}

/**
 * Build an ExtensionAggregate from a file analysis
 */
function buildExtensionAggregate(file: FileAnalysis): ExtensionAggregate {
  const methods: ServiceMethod[] = file.methods.map((m) => ({
    name: m.name,
    parameters: m.parameters.map((p) => ({ name: p.name, type: p.type })),
    returnType: m.returnType,
    isAsync: m.isAsync,
  }));

  const properties: ModelProperty[] = file.properties.map((p) => ({
    name: p.name,
    type: p.type,
    isOptional: p.type.includes('?'),
  }));

  return {
    type: 'Extension',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports },
    summary: file.summary,
    extendedType: file.name, // This should be extracted from "extension TypeName"
    methods,
    properties,
  };
}

/**
 * Build a UtilityAggregate from a file analysis
 */
function buildUtilityAggregate(file: FileAnalysis): UtilityAggregate {
  const methods: ServiceMethod[] = file.methods.map((m) => ({
    name: m.name,
    parameters: m.parameters.map((p) => ({ name: p.name, type: p.type })),
    returnType: m.returnType,
    isAsync: m.isAsync,
  }));

  const constants: ModelProperty[] = file.properties
    .filter((p) => !p.propertyWrapper)
    .map((p) => ({
      name: p.name,
      type: p.type,
      isOptional: false,
    }));

  return {
    type: 'Utility',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports },
    summary: file.summary,
    methods,
    constants,
  };
}

/**
 * Build a ModifierAggregate from a file analysis
 */
function buildModifierAggregate(file: FileAnalysis): ModifierAggregate {
  return {
    type: 'Modifier',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports },
    summary: file.summary,
    modifierName: file.name,
    appliesTo: 'View',
  };
}

/**
 * Build a StyleAggregate from a file analysis
 */
function buildStyleAggregate(file: FileAnalysis): StyleAggregate {
  // Extract styled component from conformances (e.g., ButtonStyle -> Button)
  const styledComponent =
    file.conformances.find((c) => c.endsWith('Style'))?.replace(/Style$/, '') || 'Unknown';

  return {
    type: 'Style',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports, conformances: file.conformances },
    styleName: file.name,
    styledComponent,
  };
}

/**
 * Build a TestAggregate from a file analysis
 */
function buildTestAggregate(file: FileAnalysis): TestAggregate {
  const methods: ServiceMethod[] = file.methods.map((m) => ({
    name: m.name,
    parameters: m.parameters.map((p) => ({ name: p.name, type: p.type })),
    returnType: m.returnType,
    isAsync: m.isAsync,
  }));

  // Detect test type from imports
  let testType: TestAggregate['testType'] = 'Unit';
  if (file.imports.includes('XCTest')) testType = 'Unit';
  if (file.imports.includes('XCUITest')) testType = 'UI';

  return {
    type: 'Test',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports },
    summary: file.summary,
    testType,
    testedFiles: [], // Will be populated through analysis
    testMethods: methods.filter((m) => m.name.startsWith('test')),
  };
}

/**
 * Build a MockAggregate from a file analysis
 */
function buildMockAggregate(file: FileAnalysis): MockAggregate {
  const methods: ServiceMethod[] = file.methods.map((m) => ({
    name: m.name,
    parameters: m.parameters.map((p) => ({ name: p.name, type: p.type })),
    returnType: m.returnType,
    isAsync: m.isAsync,
  }));

  // Try to extract mocked type from name (e.g., MockUserService -> UserService)
  const mockedType = file.name.replace(/^Mock/, '');

  return {
    type: 'Mock',
    name: file.name,
    files: [file.path],
    dependencies: file.dependencies,
    metadata: { imports: file.imports },
    summary: file.summary,
    mockedType,
    protocol: undefined,
    methods,
  };
}

/**
 * Build a single aggregate from a file analysis
 * @param analysis File analysis
 * @returns Aggregate or null if cannot be built
 */
function buildSingleAggregate(analysis: FileAnalysis): Aggregate | null {
  switch (analysis.fileType) {
    case 'View':
      return buildViewAggregate(analysis);
    case 'ViewModel':
      return buildViewModelAggregate(analysis);
    case 'Component':
      return buildComponentAggregate(analysis);
    case 'Model':
      return buildModelAggregate(analysis);
    case 'Protocol':
      return buildProtocolAggregate(analysis);
    case 'Service':
      return buildServiceAggregateFromFile(analysis);
    case 'Repository':
      return buildRepositoryAggregate(analysis);
    case 'Manager':
      return buildManagerAggregate(analysis);
    case 'Coordinator':
      return buildCoordinatorAggregate(analysis);
    case 'Provider':
      return buildProviderAggregate(analysis);
    case 'Factory':
      return buildFactoryAggregate(analysis);
    case 'Adapter':
      return buildAdapterAggregate(analysis);
    case 'Extension':
      return buildExtensionAggregate(analysis);
    case 'Utility':
      return buildUtilityAggregate(analysis);
    case 'Modifier':
      return buildModifierAggregate(analysis);
    case 'Style':
      return buildStyleAggregate(analysis);
    case 'Test':
      return buildTestAggregate(analysis);
    case 'Mock':
      return buildMockAggregate(analysis);
    default:
      return null;
  }
}

/**
 * Build aggregates from file analyses
 * @param analyses Array of FileAnalysis results
 * @returns Array of Aggregate objects
 */
export function buildAggregates(analyses: FileAnalysis[]): Aggregate[] {
  const aggregates: Aggregate[] = [];

  // Build individual aggregates for each file
  for (const analysis of analyses) {
    if (analysis.fileType === 'Unknown') continue;

    const aggregate = buildSingleAggregate(analysis);
    if (aggregate) {
      aggregates.push(aggregate);
    }
  }

  return aggregates;
}

/**
 * Build aggregates with grouping (legacy behavior for View+ViewModel grouping)
 * @param analyses Array of FileAnalysis results
 * @returns Array of Aggregate objects
 */
export function buildAggregatesWithGrouping(analyses: FileAnalysis[]): Aggregate[] {
  const aggregates: Aggregate[] = [];

  // Files that should be grouped
  const viewsAndViewModels = analyses.filter(
    (a) => a.fileType === 'View' || a.fileType === 'ViewModel',
  );
  // Files that shouldn't be grouped
  const otherFiles = analyses.filter(
    (a) => a.fileType !== 'View' && a.fileType !== 'ViewModel' && a.fileType !== 'Unknown',
  );

  // Group Views and ViewModels by base name
  const groups = groupByBaseName(viewsAndViewModels);

  for (const [baseName, files] of groups) {
    const hasView = files.some((f) => f.fileType === 'View');
    const hasViewModel = files.some((f) => f.fileType === 'ViewModel');

    if (hasView || hasViewModel) {
      // Build Screen aggregate (old behavior)
      aggregates.push(buildScreenAggregate(baseName, files));
    }
  }

  // Build individual aggregates for other files
  for (const analysis of otherFiles) {
    const aggregate = buildSingleAggregate(analysis);
    if (aggregate) {
      aggregates.push(aggregate);
    }
  }

  return aggregates;
}
