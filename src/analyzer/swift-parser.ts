import * as fs from 'fs';

/**
 * Types of Swift files we can detect
 */
export type FileType =
  // MVVM Core
  | 'View' // Top-level screens/pages (navigation destinations)
  | 'ViewModel' // ObservableObject or @Observable classes
  | 'Component' // Reusable UI components (smaller View structs)
  | 'Model' // Data models (Codable, Identifiable)

  // Architecture Patterns
  | 'Service' // Business logic services
  | 'Protocol' // Protocol definitions
  | 'Repository' // Data access layer (Core Data, Network, Cache)
  | 'Coordinator' // Navigation/flow control
  | 'Manager' // State/resource managers (NetworkManager, CacheManager)
  | 'Provider' // Dependency providers
  | 'Factory' // Object factories
  | 'Adapter' // Adapters/wrappers for third-party libs

  // Infrastructure
  | 'Extension' // Swift extensions
  | 'Utility' // Helper functions, constants
  | 'Modifier' // SwiftUI view modifiers
  | 'Style' // ButtonStyle, TextFieldStyle, etc.

  // Testing
  | 'Test' // Unit tests, UI tests
  | 'Mock' // Mock objects for testing

  // Unknown
  | 'Unknown';

/**
 * Property detected in a Swift file
 */
export interface SwiftProperty {
  name: string;
  type: string;
  propertyWrapper?: string;
}

/**
 * Method detected in a Swift file
 */
export interface SwiftMethod {
  name: string;
  signature: string;
  parameters: Array<{ name: string; type: string }>;
  returnType: string;
  isAsync: boolean;
}

/**
 * Result of analyzing a Swift file
 */
export interface FileAnalysis {
  path: string;
  fileType: FileType;
  name: string;
  imports: string[];
  properties: SwiftProperty[];
  methods: SwiftMethod[];
  protocols: string[];
  conformances: string[];
  dependencies: string[];
  summary?: string; // AI-generated summary from classification
}

/**
 * Check if content represents a SwiftUI View
 */
export function isView(content: string): boolean {
  // Look for struct/class conforming to View protocol
  const viewConformance = /(?:struct|class)\s+\w+\s*:\s*(?:\w+,\s*)*View/;
  // Look for SwiftUI import
  const hasSwiftUIImport = /import\s+SwiftUI/;
  // Look for body property
  const hasBody = /var\s+body\s*:\s*some\s+View/;

  return viewConformance.test(content) && (hasSwiftUIImport.test(content) || hasBody.test(content));
}

/**
 * Check if content represents a ViewModel
 */
export function isViewModel(content: string): boolean {
  // Look for ObservableObject conformance
  const hasObservableObject = /:\s*(?:\w+,\s*)*ObservableObject/;
  // Look for @Observable macro (Swift 5.9+)
  const hasObservableMacro = /@Observable\s+(?:class|actor)/;
  // Look for ViewModel in name
  const hasViewModelName = /(?:class|actor)\s+\w*ViewModel/;

  return (
    hasObservableObject.test(content) ||
    hasObservableMacro.test(content) ||
    hasViewModelName.test(content)
  );
}

/**
 * Check if content represents a Service
 */
export function isService(content: string): boolean {
  // Look for protocol definition with Service in name
  const hasServiceProtocol = /protocol\s+\w*Service(?:Protocol)?\w*/;
  // Look for class/actor with Service in name
  const hasServiceClass = /(?:class|actor)\s+\w*Service\w*/;

  return hasServiceProtocol.test(content) || hasServiceClass.test(content);
}

/**
 * Check if content represents a Model
 */
export function isModel(content: string): boolean {
  // Look for Codable conformance
  const hasCodable = /:\s*(?:\w+,\s*)*(?:Codable|Decodable|Encodable)/;
  // Look for struct/class that might be a model (not View, ViewModel, or Service)
  const isStructOrClass = /(?:struct|class)\s+\w+/;

  if (!isStructOrClass.test(content)) {
    return false;
  }

  // Exclude if it's a View, ViewModel, or Service
  if (isView(content) || isViewModel(content) || isService(content)) {
    return false;
  }

  return hasCodable.test(content);
}

/**
 * Extract the name of the main type from Swift content
 */
function extractTypeName(content: string, fileType: FileType): string {
  let pattern: RegExp;

  switch (fileType) {
    case 'View':
    case 'Component':
      pattern = /(?:struct|class)\s+(\w+)\s*:\s*(?:\w+,\s*)*View/;
      break;
    case 'ViewModel':
      pattern = /(?:class|actor)\s+(\w+)/;
      break;
    case 'Protocol':
      pattern = /protocol\s+(\w+)/;
      break;
    case 'Service':
    case 'Repository':
    case 'Manager':
    case 'Provider':
    case 'Coordinator':
    case 'Factory':
    case 'Adapter':
      pattern = /(?:protocol|class|actor|struct)\s+(\w+)/;
      break;
    case 'Model':
      pattern = /(?:struct|class)\s+(\w+)/;
      break;
    case 'Extension':
      // For extensions, try to extract the type being extended
      pattern = /extension\s+(\w+)/;
      break;
    case 'Modifier':
      pattern = /struct\s+(\w+)\s*:\s*ViewModifier/;
      break;
    case 'Style':
      pattern = /struct\s+(\w+)\s*:\s*\w+Style/;
      break;
    case 'Utility':
      // For utilities, try to extract enum or struct name
      pattern = /(?:enum|struct|class)\s+(\w+)/;
      break;
    case 'Test':
    case 'Mock':
      pattern = /(?:class|struct)\s+(\w+)/;
      break;
    default:
      // Try to extract any type name
      pattern = /(?:struct|class|actor|enum|protocol)\s+(\w+)/;
  }

  const match = content.match(pattern);
  return match ? match[1] : 'Unknown';
}

/**
 * Extract imports from Swift content
 */
function extractImports(content: string): string[] {
  const importPattern = /import\s+(\w+)/g;
  const imports: string[] = [];
  let match;

  while ((match = importPattern.exec(content)) !== null) {
    imports.push(match[1]);
  }

  return imports;
}

/**
 * Extract properties from Swift content
 */
function extractProperties(content: string, _fileType: FileType): SwiftProperty[] {
  const properties: SwiftProperty[] = [];

  // Match @State, @Published, @StateObject, @ObservedObject, @Observable properties
  const propertyWrapperPattern =
    /(@(?:State|Published|StateObject|ObservedObject|Observable|Binding|Environment|EnvironmentObject))\s+(?:private\s+|public\s+|internal\s+)?var\s+(\w+)\s*:\s*([^=\n{]+)/g;
  let match;

  while ((match = propertyWrapperPattern.exec(content)) !== null) {
    properties.push({
      name: match[2].trim(),
      type: match[3].trim(),
      propertyWrapper: match[1],
    });
  }

  // Also match regular properties (let/var without property wrappers)
  const regularPropertyPattern = /(?:let|var)\s+(\w+)\s*:\s*([^=\n{]+)/g;
  while ((match = regularPropertyPattern.exec(content)) !== null) {
    const name = match[1].trim();
    const type = match[2].trim();

    // Skip if already captured with property wrapper
    if (!properties.some((p) => p.name === name)) {
      properties.push({
        name,
        type,
      });
    }
  }

  return properties;
}

/**
 * Extract method signatures from Swift content
 */
function extractMethods(content: string): SwiftMethod[] {
  const methods: SwiftMethod[] = [];

  // Match function definitions with capturing groups for parameters and return type
  const methodPattern =
    /func\s+(\w+)\s*(?:<[^>]+>)?\s*\(([^)]*)\)\s*(async\s*)?(?:throws\s*)?(?:->\s*([^\s{]+))?/g;
  let match;

  while ((match = methodPattern.exec(content)) !== null) {
    const name = match[1];
    const paramsString = match[2];
    const isAsync = !!match[3];
    const returnType = match[4]?.trim() || 'Void';

    // Parse parameters
    const parameters: Array<{ name: string; type: string }> = [];
    if (paramsString && paramsString.trim()) {
      // Split by comma, but be careful of nested generics
      const paramMatches = paramsString.matchAll(
        /(?:_\s+)?(\w+)\s*:\s*([^,]+?)(?=\s*(?:,|$))/g,
      );
      for (const paramMatch of paramMatches) {
        parameters.push({
          name: paramMatch[1].trim(),
          type: paramMatch[2].trim(),
        });
      }
    }

    methods.push({
      name,
      signature: match[0],
      parameters,
      returnType,
      isAsync,
    });
  }

  return methods;
}

/**
 * Extract protocol definitions from Swift content
 */
function extractProtocols(content: string): string[] {
  const protocols: string[] = [];
  const protocolPattern = /protocol\s+(\w+)/g;
  let match;

  while ((match = protocolPattern.exec(content)) !== null) {
    protocols.push(match[1]);
  }

  return protocols;
}

/**
 * Extract protocol conformances from Swift content
 */
function extractConformances(content: string): string[] {
  const conformances: string[] = [];
  const conformancePattern = /(?:struct|class|actor|enum)\s+\w+\s*:\s*([^{]+)/g;
  let match;

  while ((match = conformancePattern.exec(content)) !== null) {
    const conformanceList = match[1].split(',').map((c) => c.trim());
    conformances.push(...conformanceList);
  }

  return conformances;
}

/**
 * Extract dependencies from property types and imports
 */
function extractDependencies(content: string, properties: SwiftProperty[]): string[] {
  const dependencies = new Set<string>();

  // Extract from property types (look for custom types that might be services/dependencies)
  for (const prop of properties) {
    // Match types that end with "Service", "Manager", "Repository", etc.
    const dependencyPattern = /(\w+(?:Service|Manager|Repository|Provider|Handler|Controller))/;
    const match = prop.type.match(dependencyPattern);
    if (match) {
      dependencies.add(match[1]);
    }
  }

  return Array.from(dependencies);
}

/**
 * Analyze a Swift file using AI classification
 * @param path Path to the Swift file
 * @param classifier AI classifier instance
 * @returns FileAnalysis or null if file cannot be read
 */
export async function analyzeSwiftFile(
  path: string,
  classifier: {
    classifyFile: (path: string, content: string) => Promise<{ fileType: FileType; summary?: string }>;
  },
): Promise<FileAnalysis | null> {
  try {
    const content = fs.readFileSync(path, 'utf-8');

    // Use AI to classify
    const classification = await classifier.classifyFile(path, content);
    const fileType = classification.fileType;

    const name = extractTypeName(content, fileType);
    const imports = extractImports(content);
    const properties = extractProperties(content, fileType);
    const methods = extractMethods(content);
    const protocols = extractProtocols(content);
    const conformances = extractConformances(content);
    const dependencies = extractDependencies(content, properties);

    return {
      path,
      fileType,
      name,
      imports,
      properties,
      methods,
      protocols,
      conformances,
      dependencies,
      summary: classification.summary,
    };
  } catch (error) {
    console.error(`Error analyzing file ${path}:`, error);
    return null;
  }
}
