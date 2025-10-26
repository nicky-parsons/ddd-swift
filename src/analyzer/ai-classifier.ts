import { query } from '@anthropic-ai/claude-agent-sdk';
import type { FileType } from './swift-parser.js';

/**
 * Result of AI classification
 */
export interface ClassificationResult {
  fileType: FileType;
  confidence: 'high' | 'medium' | 'low';
  reasoning: string;
  summary?: string; // Concise 1-sentence summary of what this file does
}

/**
 * AI-powered classifier for Swift files
 * Uses Claude Agent SDK to intelligently classify files based on their content
 * This uses the user's existing Claude Code subscription, no API key needed!
 */
export class AIClassifier {
  /**
   * Classify a Swift file using AI via the Agent SDK
   * @param filePath Path to the file (for context)
   * @param content Swift file content
   * @returns Classification result
   */
  async classifyFile(filePath: string, content: string): Promise<ClassificationResult> {
    const prompt = this.buildClassificationPrompt(filePath, content);

    try {
      // Use Agent SDK query() - leverages user's Claude Code subscription
      const result = query({
        prompt,
        options: {
          model: 'claude-3-5-haiku-latest', // Fast and cost-effective
          maxTurns: 1, // Single turn for classification
          allowedTools: [], // No tools needed for classification
          permissionMode: 'bypassPermissions', // No user interaction needed
          settingSources: [], // Don't load filesystem settings
        },
      });

      // Collect response from streaming messages
      let responseText = '';
      for await (const message of result) {
        if (message.type === 'assistant') {
          // Extract text from assistant message
          const assistantMsg = message as any;
          if (assistantMsg.message?.content) {
            const content = Array.isArray(assistantMsg.message.content)
              ? assistantMsg.message.content
              : [assistantMsg.message.content];
            for (const item of content) {
              if (typeof item === 'string') {
                responseText += item;
              } else if (item && typeof item === 'object' && 'text' in item) {
                responseText += item.text;
              }
            }
          }
        } else if (message.type === 'result') {
          // Extract text from result message
          const resultMsg = message as any;
          if (typeof resultMsg.result === 'string') {
            responseText += resultMsg.result;
          }
        }
      }

      if (!responseText || responseText.trim().length === 0) {
        console.error(`AI classification returned empty response for ${filePath}`);
        return {
          fileType: 'Unknown',
          confidence: 'low',
          reasoning: 'Empty AI response',
        };
      }

      return this.parseClassificationResponse(responseText);
    } catch (error) {
      console.error(`AI classification failed for ${filePath}:`, error);
      if (error instanceof Error) {
        console.error('Error details:', error.message, error.stack);
      }
      return {
        fileType: 'Unknown',
        confidence: 'low',
        reasoning: `AI classification error: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Build the classification prompt
   */
  private buildClassificationPrompt(filePath: string, content: string): string {
    return `You are a Swift/iOS code analyzer. Classify the following Swift file into EXACTLY ONE of these type names:

View, ViewModel, Component, Model, Service, Protocol, Repository, Coordinator, Manager, Provider, Factory, Adapter, Extension, Utility, Modifier, Style, Test, Mock

Type descriptions:
- View: Top-level screens/pages that are navigation destinations (full screen views)
- ViewModel: ObservableObject or @Observable classes that manage state
- Component: Reusable UI components (small View structs used to compose screens)
- Model: Data models (Codable, Identifiable structs/classes)
- Service: Business logic services
- Protocol: Protocol definitions (especially if that's the primary purpose of the file)
- Repository: Data access layer (Core Data, Network, Cache)
- Coordinator: Navigation/flow control
- Manager: State/resource managers (NetworkManager, CacheManager)
- Provider: Dependency providers
- Factory: Object factories
- Adapter: Adapters/wrappers for third-party libs
- Extension: Swift extensions
- Utility: Helper functions, constants
- Modifier: SwiftUI view modifiers
- Style: ButtonStyle, TextFieldStyle, etc.
- Test: Unit tests, UI tests
- Mock: Mock objects for testing

Important: You MUST respond with ONLY one of the exact type names listed above (View, ViewModel, Component, Model, Service, Protocol, Repository, Coordinator, Manager, Provider, Factory, Adapter, Extension, Utility, Modifier, Style, Test, or Mock).

File path: ${filePath}

Content:
\`\`\`swift
${content.slice(0, 3000)} ${content.length > 3000 ? '... (truncated)' : ''}
\`\`\`

Respond in this EXACT format:
TYPE: <one of the exact type names listed above>
CONFIDENCE: <high|medium|low>
REASONING: <1-2 sentence explanation>
SUMMARY: <1 concise sentence describing what this does>`;
  }

  /**
   * Parse the AI response into a ClassificationResult
   */
  private parseClassificationResponse(response: string): ClassificationResult {
    const typeMatch = response.match(/TYPE:\s*(\w+)/i);
    const confidenceMatch = response.match(/CONFIDENCE:\s*(high|medium|low)/i);
    const reasoningMatch = response.match(/REASONING:\s*(.+?)(?:\n|SUMMARY:|$)/is);
    const summaryMatch = response.match(/SUMMARY:\s*(.+?)(?:\n|$)/is);

    const fileType = (typeMatch?.[1] || 'Unknown') as FileType;
    const confidence = (confidenceMatch?.[1] || 'low') as 'high' | 'medium' | 'low';
    const reasoning = reasoningMatch?.[1]?.trim() || 'No reasoning provided';
    const summary = summaryMatch?.[1]?.trim();

    return {
      fileType,
      confidence,
      reasoning,
      summary,
    };
  }

  /**
   * Batch classify multiple files
   * @param files Array of {path, content} objects
   * @returns Array of classification results
   */
  async classifyBatch(
    files: Array<{ path: string; content: string }>,
  ): Promise<ClassificationResult[]> {
    // Process in parallel but limit concurrency to avoid rate limits
    const BATCH_SIZE = 5;
    const results: ClassificationResult[] = [];

    for (let i = 0; i < files.length; i += BATCH_SIZE) {
      const batch = files.slice(i, i + BATCH_SIZE);
      const batchResults = await Promise.all(
        batch.map((file) => this.classifyFile(file.path, file.content)),
      );
      results.push(...batchResults);
    }

    return results;
  }
}

/**
 * Create a singleton classifier instance
 */
let globalClassifier: AIClassifier | null = null;

/**
 * Get or create the global classifier instance
 */
export function getClassifier(): AIClassifier {
  if (!globalClassifier) {
    globalClassifier = new AIClassifier();
  }
  return globalClassifier;
}
