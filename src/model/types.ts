/**
 * Aggregate type system for Swift/iOS artifacts
 */
export type AggregateType =
  // MVVM Core
  | 'View' // Top-level screens/pages (navigation destinations)
  | 'ViewModel' // ObservableObject or @Observable classes
  | 'Component' // Reusable UI components (smaller View structs)
  | 'Model' // Data models (Codable, Identifiable)

  // Architecture Patterns
  | 'Service' // Business logic services
  | 'Protocol' // Protocol definitions
  | 'Repository' // Data access layer
  | 'Coordinator' // Navigation/flow control
  | 'Manager' // State/resource managers
  | 'Provider' // Dependency providers
  | 'Factory' // Object factories
  | 'Adapter' // Adapters/wrappers

  // Infrastructure
  | 'Extension' // Swift extensions
  | 'Utility' // Helper functions, constants
  | 'Modifier' // SwiftUI view modifiers
  | 'Style' // ButtonStyle, TextFieldStyle, etc.

  // Testing
  | 'Test' // Unit tests, UI tests
  | 'Mock' // Mock objects for testing

  // Deprecated (for backwards compatibility)
  | 'Screen'; // @deprecated Use 'View' instead

/**
 * Base Aggregate interface
 * Represents a cohesive unit of related code files
 */
export interface Aggregate {
  type: AggregateType;
  name: string;
  files: string[];
  dependencies: string[];
  metadata: Record<string, unknown>;
  summary?: string; // AI-generated concise summary of what this aggregate does
}

/**
 * View Aggregate
 * Represents a top-level screen/page in the iOS app
 */
export interface ViewAggregate extends Aggregate {
  type: 'View';
  viewModel?: string;
  components: string[]; // Related component files
  state: StateProperty[];
}

/**
 * Screen Aggregate (deprecated - use ViewAggregate instead)
 * @deprecated Use ViewAggregate for new code
 */
export interface ScreenAggregate extends Aggregate {
  type: 'Screen';
  view: string;
  viewModel?: string;
  coordinator?: string;
  state: StateProperty[];
}

/**
 * ViewModel Aggregate
 * Represents a ViewModel that manages state for View(s)
 */
export interface ViewModelAggregate extends Aggregate {
  type: 'ViewModel';
  relatedViews: string[]; // Views that use this ViewModel
  state: StateProperty[];
  methods: ServiceMethod[]; // Methods available on the ViewModel
}

/**
 * Component Aggregate
 * Represents a reusable UI component
 */
export interface ComponentAggregate extends Aggregate {
  type: 'Component';
  usedInViews: string[]; // Views that use this component
  state: StateProperty[];
}

/**
 * State property in a View or ViewModel
 */
export interface StateProperty {
  name: string;
  type: string;
  propertyWrapper: '@State' | '@Published' | '@StateObject' | '@ObservedObject' | '@Observable';
}

/**
 * Protocol Aggregate
 * Represents a protocol definition
 */
export interface ProtocolAggregate extends Aggregate {
  type: 'Protocol';
  methods: ServiceMethod[];
  implementations: string[]; // Files that implement this protocol
}

/**
 * Service Aggregate
 * Represents a service layer component (protocol + implementation)
 */
export interface ServiceAggregate extends Aggregate {
  type: 'Service';
  protocol?: string;
  implementation: string;
  methods: ServiceMethod[];
}

/**
 * Repository Aggregate
 * Represents a data access layer component
 */
export interface RepositoryAggregate extends Aggregate {
  type: 'Repository';
  protocol?: string;
  methods: ServiceMethod[];
  dataSource: 'CoreData' | 'Network' | 'Cache' | 'Unknown';
}

/**
 * Manager Aggregate
 * Represents a resource/state manager
 */
export interface ManagerAggregate extends Aggregate {
  type: 'Manager';
  managedResource: string; // e.g., "Network", "Cache", "Location"
  methods: ServiceMethod[];
}

/**
 * Coordinator Aggregate
 * Represents a navigation/flow coordinator
 */
export interface CoordinatorAggregate extends Aggregate {
  type: 'Coordinator';
  managedViews: string[]; // Views this coordinator manages
  methods: ServiceMethod[];
}

/**
 * Provider Aggregate
 * Represents a dependency provider
 */
export interface ProviderAggregate extends Aggregate {
  type: 'Provider';
  providedDependencies: string[];
}

/**
 * Factory Aggregate
 * Represents an object factory
 */
export interface FactoryAggregate extends Aggregate {
  type: 'Factory';
  createdTypes: string[]; // Types this factory creates
  methods: ServiceMethod[];
}

/**
 * Adapter Aggregate
 * Represents an adapter/wrapper
 */
export interface AdapterAggregate extends Aggregate {
  type: 'Adapter';
  wrappedLibrary: string;
  methods: ServiceMethod[];
}

/**
 * Method signature in a service
 */
export interface ServiceMethod {
  name: string;
  parameters: MethodParameter[];
  returnType: string;
  isAsync: boolean;
}

/**
 * Method parameter
 */
export interface MethodParameter {
  label?: string;
  name: string;
  type: string;
}

/**
 * Model Aggregate
 * Represents data models/entities
 */
export interface ModelAggregate extends Aggregate {
  type: 'Model';
  properties: ModelProperty[];
  relationships: ModelRelationship[];
  conformances: string[];
}

/**
 * Extension Aggregate
 * Represents Swift extensions
 */
export interface ExtensionAggregate extends Aggregate {
  type: 'Extension';
  extendedType: string;
  methods: ServiceMethod[];
  properties: ModelProperty[];
}

/**
 * Utility Aggregate
 * Represents helper functions and constants
 */
export interface UtilityAggregate extends Aggregate {
  type: 'Utility';
  methods: ServiceMethod[];
  constants: ModelProperty[];
}

/**
 * Modifier Aggregate
 * Represents SwiftUI view modifiers
 */
export interface ModifierAggregate extends Aggregate {
  type: 'Modifier';
  modifierName: string;
  appliesTo: string; // Type this modifier applies to (e.g., "View")
}

/**
 * Style Aggregate
 * Represents SwiftUI styles (ButtonStyle, TextFieldStyle, etc.)
 */
export interface StyleAggregate extends Aggregate {
  type: 'Style';
  styleName: string;
  styledComponent: string; // e.g., "Button", "TextField"
}

/**
 * Test Aggregate
 * Represents unit tests or UI tests
 */
export interface TestAggregate extends Aggregate {
  type: 'Test';
  testType: 'Unit' | 'UI' | 'Integration';
  testedFiles: string[]; // Files being tested
  testMethods: ServiceMethod[];
}

/**
 * Mock Aggregate
 * Represents mock objects for testing
 */
export interface MockAggregate extends Aggregate {
  type: 'Mock';
  mockedType: string;
  protocol?: string;
  methods: ServiceMethod[];
}

/**
 * Property in a model
 */
export interface ModelProperty {
  name: string;
  type: string;
  isOptional: boolean;
  defaultValue?: string;
}

/**
 * Relationship to other models
 */
export interface ModelRelationship {
  name: string;
  relatedModel: string;
  cardinality: 'one' | 'many';
}

/**
 * Project Model
 * Root container for the entire Swift project model
 */
export interface ProjectModel {
  aggregates: Aggregate[];
  lastUpdated: string;
  projectPath: string;
}
