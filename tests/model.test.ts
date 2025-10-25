import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { loadModel, saveModel } from '../src/model/storage.js';
import type { ProjectModel, ScreenAggregate, ServiceAggregate } from '../src/model/types.js';

describe('Model Storage', () => {
  const testProjectPath = path.join(process.cwd(), 'test-project');
  const modelDir = path.join(testProjectPath, '.swift-ddd');
  const modelPath = path.join(modelDir, 'model.json');

  beforeEach(() => {
    // Clean up any existing test project directory
    if (fs.existsSync(testProjectPath)) {
      fs.rmSync(testProjectPath, { recursive: true, force: true });
    }
    // Create test project directory
    fs.mkdirSync(testProjectPath, { recursive: true });
  });

  afterEach(() => {
    // Clean up after tests
    if (fs.existsSync(testProjectPath)) {
      fs.rmSync(testProjectPath, { recursive: true, force: true });
    }
  });

  it('should return null when loading a non-existent model', () => {
    const model = loadModel(testProjectPath);
    expect(model).toBeNull();
  });

  it('should save and load a model successfully', () => {
    const screenAggregate: ScreenAggregate = {
      type: 'Screen',
      name: 'Game',
      files: ['GameView.swift', 'GameViewModel.swift'],
      dependencies: ['AudioService'],
      metadata: {},
      view: 'GameView.swift',
      viewModel: 'GameViewModel.swift',
      state: [
        {
          name: 'isPlaying',
          type: 'Bool',
          propertyWrapper: '@State',
        },
        {
          name: 'score',
          type: 'Int',
          propertyWrapper: '@Published',
        },
      ],
    };

    const serviceAggregate: ServiceAggregate = {
      type: 'Service',
      name: 'Audio',
      files: ['AudioService.swift', 'AudioServiceProtocol.swift'],
      dependencies: [],
      metadata: {},
      protocol: 'AudioServiceProtocol.swift',
      implementation: 'AudioService.swift',
      methods: [
        {
          name: 'play',
          parameters: [{ name: 'sound', type: 'String' }],
          returnType: 'Void',
          isAsync: false,
        },
      ],
    };

    const model: ProjectModel = {
      aggregates: [screenAggregate, serviceAggregate],
      lastUpdated: new Date().toISOString(),
      projectPath: testProjectPath,
    };

    // Save the model
    saveModel(testProjectPath, model);

    // Verify the file was created
    expect(fs.existsSync(modelPath)).toBe(true);

    // Load the model back
    const loadedModel = loadModel(testProjectPath);

    // Verify the loaded model matches the original
    expect(loadedModel).not.toBeNull();
    expect(loadedModel?.aggregates).toHaveLength(2);
    expect(loadedModel?.aggregates[0].type).toBe('Screen');
    expect(loadedModel?.aggregates[0].name).toBe('Game');
    expect(loadedModel?.aggregates[1].type).toBe('Service');
    expect(loadedModel?.aggregates[1].name).toBe('Audio');
    expect(loadedModel?.projectPath).toBe(testProjectPath);
  });

  it('should persist model data correctly across save/load cycles', () => {
    const screenAggregate: ScreenAggregate = {
      type: 'Screen',
      name: 'Settings',
      files: ['SettingsView.swift', 'SettingsViewModel.swift'],
      dependencies: [],
      metadata: { complexity: 'low' },
      view: 'SettingsView.swift',
      viewModel: 'SettingsViewModel.swift',
      state: [
        {
          name: 'isDarkMode',
          type: 'Bool',
          propertyWrapper: '@Published',
        },
      ],
    };

    const model: ProjectModel = {
      aggregates: [screenAggregate],
      lastUpdated: '2024-01-01T00:00:00.000Z',
      projectPath: testProjectPath,
    };

    // First save
    saveModel(testProjectPath, model);

    // First load
    const loadedModel1 = loadModel(testProjectPath);
    expect(loadedModel1).not.toBeNull();
    expect(loadedModel1?.lastUpdated).toBe('2024-01-01T00:00:00.000Z');

    // Modify and save again
    if (loadedModel1) {
      loadedModel1.lastUpdated = '2024-01-02T00:00:00.000Z';
      loadedModel1.aggregates[0].dependencies = ['ThemeService'];
      saveModel(testProjectPath, loadedModel1);
    }

    // Second load
    const loadedModel2 = loadModel(testProjectPath);
    expect(loadedModel2).not.toBeNull();
    expect(loadedModel2?.lastUpdated).toBe('2024-01-02T00:00:00.000Z');
    expect(loadedModel2?.aggregates[0].dependencies).toContain('ThemeService');
  });

  it('should create .swift-ddd directory if it does not exist', () => {
    const model: ProjectModel = {
      aggregates: [],
      lastUpdated: new Date().toISOString(),
      projectPath: testProjectPath,
    };

    // Verify directory doesn't exist yet
    expect(fs.existsSync(modelDir)).toBe(false);

    // Save model
    saveModel(testProjectPath, model);

    // Verify directory was created
    expect(fs.existsSync(modelDir)).toBe(true);
    expect(fs.existsSync(modelPath)).toBe(true);
  });

  it('should handle empty aggregates array', () => {
    const model: ProjectModel = {
      aggregates: [],
      lastUpdated: new Date().toISOString(),
      projectPath: testProjectPath,
    };

    saveModel(testProjectPath, model);
    const loadedModel = loadModel(testProjectPath);

    expect(loadedModel).not.toBeNull();
    expect(loadedModel?.aggregates).toHaveLength(0);
  });
});
