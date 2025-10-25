import { describe, it, expect } from 'vitest';
import { loadModel } from '../src/model/storage.js';
import path from 'path';

describe('MCP Server Integration', () => {
  it('should load the example model', () => {
    const examplePath = path.join(process.cwd(), 'examples', 'sample-ios-project');
    const model = loadModel(examplePath);

    expect(model).not.toBeNull();
    expect(model?.aggregates).toHaveLength(7);
  });

  it('should have correct aggregate types in example', () => {
    const examplePath = path.join(process.cwd(), 'examples', 'sample-ios-project');
    const model = loadModel(examplePath);

    expect(model).not.toBeNull();

    const screenCount = model?.aggregates.filter((a) => a.type === 'Screen').length;
    const serviceCount = model?.aggregates.filter((a) => a.type === 'Service').length;
    const modelCount = model?.aggregates.filter((a) => a.type === 'Model').length;

    expect(screenCount).toBe(3);
    expect(serviceCount).toBe(2);
    expect(modelCount).toBe(2);
  });

  it('should find Game screen with dependencies', () => {
    const examplePath = path.join(process.cwd(), 'examples', 'sample-ios-project');
    const model = loadModel(examplePath);

    expect(model).not.toBeNull();

    const gameScreen = model?.aggregates.find((a) => a.type === 'Screen' && a.name === 'Game');
    expect(gameScreen).toBeDefined();
    expect(gameScreen?.dependencies).toContain('AudioService');
  });

  it('should find AudioService aggregate', () => {
    const examplePath = path.join(process.cwd(), 'examples', 'sample-ios-project');
    const model = loadModel(examplePath);

    expect(model).not.toBeNull();

    const audioService = model?.aggregates.find((a) => a.type === 'Service' && a.name === 'Audio');
    expect(audioService).toBeDefined();
    expect(audioService?.files).toHaveLength(2);
  });

  it('should find User model', () => {
    const examplePath = path.join(process.cwd(), 'examples', 'sample-ios-project');
    const model = loadModel(examplePath);

    expect(model).not.toBeNull();

    const userModel = model?.aggregates.find((a) => a.type === 'Model' && a.name === 'User');
    expect(userModel).toBeDefined();
  });

  it('should calculate dependency graph correctly', () => {
    const examplePath = path.join(process.cwd(), 'examples', 'sample-ios-project');
    const model = loadModel(examplePath);

    expect(model).not.toBeNull();

    // Game depends on AudioService
    const gameScreen = model?.aggregates.find((a) => a.name === 'Game');
    expect(gameScreen?.dependencies).toContain('AudioService');

    // Find what depends on Game
    const dependsOnGame = model?.aggregates.filter((a) => a.dependencies.includes('Game'));
    expect(dependsOnGame).toHaveLength(1);
    expect(dependsOnGame?.[0].name).toBe('Results');
  });
});
