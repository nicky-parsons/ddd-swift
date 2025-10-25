import * as fs from 'fs';
import * as path from 'path';
import { ProjectModel } from './types.js';

const MODEL_DIR = '.swift-ddd';
const MODEL_FILE = 'model.json';

/**
 * Get the full path to the model file for a given project
 */
function getModelPath(projectPath: string): string {
  return path.join(projectPath, MODEL_DIR, MODEL_FILE);
}

/**
 * Load the project model from disk
 * @param projectPath The root path of the Swift project
 * @returns The loaded ProjectModel or null if it doesn't exist
 */
export function loadModel(projectPath: string): ProjectModel | null {
  const modelPath = getModelPath(projectPath);

  if (!fs.existsSync(modelPath)) {
    return null;
  }

  try {
    const content = fs.readFileSync(modelPath, 'utf-8');
    const model = JSON.parse(content) as ProjectModel;
    return model;
  } catch (error) {
    console.error(`Error loading model from ${modelPath}:`, error);
    return null;
  }
}

/**
 * Save the project model to disk
 * @param projectPath The root path of the Swift project
 * @param model The ProjectModel to save
 */
export function saveModel(projectPath: string, model: ProjectModel): void {
  const modelDir = path.join(projectPath, MODEL_DIR);
  const modelPath = getModelPath(projectPath);

  // Create directory if it doesn't exist
  if (!fs.existsSync(modelDir)) {
    fs.mkdirSync(modelDir, { recursive: true });
  }

  try {
    const content = JSON.stringify(model, null, 2);
    fs.writeFileSync(modelPath, content, 'utf-8');
  } catch (error) {
    console.error(`Error saving model to ${modelPath}:`, error);
    throw error;
  }
}
