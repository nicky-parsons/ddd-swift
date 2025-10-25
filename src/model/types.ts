/**
 * Base Aggregate interface
 * Represents a cohesive unit of related code files
 */
export interface Aggregate {
  type: 'Screen' | 'Service' | 'Model';
  name: string;
  files: string[];
  dependencies: string[];
  metadata: Record<string, unknown>;
}

/**
 * Screen Aggregate
 * Represents a screen/feature in the iOS app (typically View + ViewModel)
 */
export interface ScreenAggregate extends Aggregate {
  type: 'Screen';
  view: string;
  viewModel?: string;
  coordinator?: string;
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
