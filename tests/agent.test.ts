import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { diffModels, hasChanges } from '../src/agent/diff.js';
import { updateModel } from '../src/agent/update-model.js';
import { loadModel } from '../src/model/storage.js';
import type { ProjectModel, ScreenAggregate, ServiceAggregate } from '../src/model/types.js';

describe('Model Diffing', () => {
  it('should detect no changes for identical models', () => {
    const model: ProjectModel = {
      aggregates: [
        {
          type: 'Screen',
          name: 'Game',
          files: ['GameView.swift'],
          dependencies: [],
          metadata: {},
          view: 'GameView.swift',
          state: [],
        } as ScreenAggregate,
      ],
      lastUpdated: '2024-01-01T00:00:00.000Z',
      projectPath: '/test',
    };

    const diff = diffModels(model, model);

    expect(hasChanges(diff)).toBe(false);
    expect(diff.added).toHaveLength(0);
    expect(diff.modified).toHaveLength(0);
    expect(diff.removed).toHaveLength(0);
  });

  it('should detect added aggregates', () => {
    const oldModel: ProjectModel = {
      aggregates: [],
      lastUpdated: '2024-01-01T00:00:00.000Z',
      projectPath: '/test',
    };

    const newModel: ProjectModel = {
      aggregates: [
        {
          type: 'Screen',
          name: 'Game',
          files: ['GameView.swift'],
          dependencies: [],
          metadata: {},
          view: 'GameView.swift',
          state: [],
        } as ScreenAggregate,
      ],
      lastUpdated: '2024-01-02T00:00:00.000Z',
      projectPath: '/test',
    };

    const diff = diffModels(oldModel, newModel);

    expect(hasChanges(diff)).toBe(true);
    expect(diff.added).toHaveLength(1);
    expect(diff.added[0].name).toBe('Game');
    expect(diff.modified).toHaveLength(0);
    expect(diff.removed).toHaveLength(0);
  });

  it('should detect removed aggregates', () => {
    const oldModel: ProjectModel = {
      aggregates: [
        {
          type: 'Screen',
          name: 'Game',
          files: ['GameView.swift'],
          dependencies: [],
          metadata: {},
          view: 'GameView.swift',
          state: [],
        } as ScreenAggregate,
      ],
      lastUpdated: '2024-01-01T00:00:00.000Z',
      projectPath: '/test',
    };

    const newModel: ProjectModel = {
      aggregates: [],
      lastUpdated: '2024-01-02T00:00:00.000Z',
      projectPath: '/test',
    };

    const diff = diffModels(oldModel, newModel);

    expect(hasChanges(diff)).toBe(true);
    expect(diff.added).toHaveLength(0);
    expect(diff.modified).toHaveLength(0);
    expect(diff.removed).toHaveLength(1);
    expect(diff.removed[0].name).toBe('Game');
  });

  it('should detect modified aggregates with file changes', () => {
    const oldModel: ProjectModel = {
      aggregates: [
        {
          type: 'Screen',
          name: 'Game',
          files: ['GameView.swift'],
          dependencies: [],
          metadata: {},
          view: 'GameView.swift',
          state: [],
        } as ScreenAggregate,
      ],
      lastUpdated: '2024-01-01T00:00:00.000Z',
      projectPath: '/test',
    };

    const newModel: ProjectModel = {
      aggregates: [
        {
          type: 'Screen',
          name: 'Game',
          files: ['GameView.swift', 'GameViewModel.swift'],
          dependencies: [],
          metadata: {},
          view: 'GameView.swift',
          viewModel: 'GameViewModel.swift',
          state: [],
        } as ScreenAggregate,
      ],
      lastUpdated: '2024-01-02T00:00:00.000Z',
      projectPath: '/test',
    };

    const diff = diffModels(oldModel, newModel);

    expect(hasChanges(diff)).toBe(true);
    expect(diff.added).toHaveLength(0);
    expect(diff.modified).toHaveLength(1);
    expect(diff.modified[0].aggregate.name).toBe('Game');
    expect(diff.modified[0].changes).toContain('Added file: GameViewModel.swift');
    expect(diff.removed).toHaveLength(0);
  });

  it('should detect modified aggregates with dependency changes', () => {
    const oldModel: ProjectModel = {
      aggregates: [
        {
          type: 'Screen',
          name: 'Game',
          files: ['GameView.swift'],
          dependencies: [],
          metadata: {},
          view: 'GameView.swift',
          state: [],
        } as ScreenAggregate,
      ],
      lastUpdated: '2024-01-01T00:00:00.000Z',
      projectPath: '/test',
    };

    const newModel: ProjectModel = {
      aggregates: [
        {
          type: 'Screen',
          name: 'Game',
          files: ['GameView.swift'],
          dependencies: ['AudioService'],
          metadata: {},
          view: 'GameView.swift',
          state: [],
        } as ScreenAggregate,
      ],
      lastUpdated: '2024-01-02T00:00:00.000Z',
      projectPath: '/test',
    };

    const diff = diffModels(oldModel, newModel);

    expect(hasChanges(diff)).toBe(true);
    expect(diff.modified).toHaveLength(1);
    expect(diff.modified[0].changes).toContain('Added dependency: AudioService');
  });

  it('should handle null old model (initial creation)', () => {
    const newModel: ProjectModel = {
      aggregates: [
        {
          type: 'Screen',
          name: 'Game',
          files: ['GameView.swift'],
          dependencies: [],
          metadata: {},
          view: 'GameView.swift',
          state: [],
        } as ScreenAggregate,
        {
          type: 'Service',
          name: 'Audio',
          files: ['AudioService.swift'],
          dependencies: [],
          metadata: {},
          implementation: 'AudioService.swift',
          methods: [],
        } as ServiceAggregate,
      ],
      lastUpdated: '2024-01-01T00:00:00.000Z',
      projectPath: '/test',
    };

    const diff = diffModels(null, newModel);

    expect(hasChanges(diff)).toBe(true);
    expect(diff.added).toHaveLength(2);
    expect(diff.modified).toHaveLength(0);
    expect(diff.removed).toHaveLength(0);
  });
});

describe('Update Model Integration', () => {
  const testProjectPath = path.join(process.cwd(), 'test-swift-project');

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

  it('should create initial model for empty project', async () => {
    await updateModel(testProjectPath);

    const model = loadModel(testProjectPath);
    expect(model).not.toBeNull();
    expect(model?.aggregates).toHaveLength(0);
  });

  it.skip('should detect new Swift file added', async () => {
    // First run - empty project
    await updateModel(testProjectPath);

    // Add a Swift file
    const swiftFile = path.join(testProjectPath, 'GameView.swift');
    fs.writeFileSync(
      swiftFile,
      `
import SwiftUI

struct GameView: View {
    var body: some View {
        Text("Game")
    }
}
`
    );

    // Second run - should detect new file
    await updateModel(testProjectPath);

    const model = loadModel(testProjectPath);
    expect(model?.aggregates).toHaveLength(1);
    expect(model?.aggregates[0].type).toBe('View');
    expect(model?.aggregates[0].name).toBe('GameView');
  });

  it.skip('should detect when no changes occur', async () => {
    // Create a Swift file
    const swiftFile = path.join(testProjectPath, 'GameView.swift');
    fs.writeFileSync(
      swiftFile,
      `
import SwiftUI

struct GameView: View {
    var body: some View {
        Text("Game")
    }
}
`
    );

    // First run
    await updateModel(testProjectPath);
    const model1 = loadModel(testProjectPath);

    // Second run without changes
    await updateModel(testProjectPath);
    const model2 = loadModel(testProjectPath);

    // Should have same aggregate count
    expect(model1?.aggregates).toHaveLength(1);
    expect(model2?.aggregates).toHaveLength(1);
  });

  it.skip('should detect removed Swift file', async () => {
    // Create a Swift file
    const swiftFile = path.join(testProjectPath, 'GameView.swift');
    fs.writeFileSync(
      swiftFile,
      `
import SwiftUI

struct GameView: View {
    var body: some View {
        Text("Game")
    }
}
`
    );

    // First run
    await updateModel(testProjectPath);
    expect(loadModel(testProjectPath)?.aggregates).toHaveLength(1);

    // Remove the file
    fs.unlinkSync(swiftFile);

    // Second run
    await updateModel(testProjectPath);
    expect(loadModel(testProjectPath)?.aggregates).toHaveLength(0);
  });
});
