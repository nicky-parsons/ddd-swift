#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { loadModel } from './model/storage.js';
import type { ProjectModel, Aggregate } from './model/types.js';

/**
 * MCP Server for Swift DDD Model
 */
class SwiftDDDServer {
  private server: Server;
  private model: ProjectModel | null = null;

  constructor() {
    this.server = new Server(
      {
        name: 'ddd-swift',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupHandlers();
  }

  /**
   * Load the model from the current working directory
   */
  private loadProjectModel(): void {
    const cwd = process.cwd();
    this.model = loadModel(cwd);

    if (!this.model) {
      console.error(
        `No DDD model found in ${cwd}. Run 'ddd-swift update' to generate the model.`
      );
    }
  }

  /**
   * Setup MCP request handlers
   */
  private setupHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      const tools: Tool[] = [
        {
          name: 'list_aggregates',
          description:
            'List all aggregates in the Swift project, optionally filtered by type (Screen, Service, Model)',
          inputSchema: {
            type: 'object',
            properties: {
              type: {
                type: 'string',
                enum: ['Screen', 'Service', 'Model'],
                description: 'Optional filter by aggregate type',
              },
            },
          },
        },
        {
          name: 'describe_aggregate',
          description: 'Get detailed information about a specific aggregate',
          inputSchema: {
            type: 'object',
            properties: {
              type: {
                type: 'string',
                enum: ['Screen', 'Service', 'Model'],
                description: 'Type of the aggregate',
              },
              name: {
                type: 'string',
                description: 'Name of the aggregate',
              },
            },
            required: ['type', 'name'],
          },
        },
        {
          name: 'query_dependencies',
          description:
            'Query what an aggregate depends on and what depends on it',
          inputSchema: {
            type: 'object',
            properties: {
              aggregateName: {
                type: 'string',
                description: 'Name of the aggregate to query',
              },
            },
            required: ['aggregateName'],
          },
        },
        {
          name: 'get_model_stats',
          description:
            'Get overview statistics about the project model (aggregate counts, last updated, etc.)',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
      ];

      return { tools };
    });

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      // Ensure model is loaded
      if (!this.model) {
        this.loadProjectModel();
      }

      if (!this.model) {
        return {
          content: [
            {
              type: 'text',
              text: 'Error: No DDD model found. Run "ddd-swift update" first.',
            },
          ],
        };
      }

      switch (name) {
        case 'list_aggregates':
          return this.handleListAggregates(args as { type?: string });

        case 'describe_aggregate':
          return this.handleDescribeAggregate(
            args as { type: string; name: string }
          );

        case 'query_dependencies':
          return this.handleQueryDependencies(
            args as { aggregateName: string }
          );

        case 'get_model_stats':
          return this.handleGetModelStats();

        default:
          return {
            content: [
              {
                type: 'text',
                text: `Unknown tool: ${name}`,
              },
            ],
          };
      }
    });
  }

  /**
   * Handle list_aggregates tool
   */
  private handleListAggregates(args: {
    type?: string;
  }): { content: Array<{ type: string; text: string }> } {
    if (!this.model) {
      return {
        content: [{ type: 'text', text: 'Error: Model not loaded' }],
      };
    }

    let aggregates = this.model.aggregates;

    // Filter by type if specified
    if (args.type) {
      aggregates = aggregates.filter((a) => a.type === args.type);
    }

    const result = aggregates.map((a) => ({
      type: a.type,
      name: a.name,
    }));

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  }

  /**
   * Handle describe_aggregate tool
   */
  private handleDescribeAggregate(args: {
    type: string;
    name: string;
  }): { content: Array<{ type: string; text: string }> } {
    if (!this.model) {
      return {
        content: [{ type: 'text', text: 'Error: Model not loaded' }],
      };
    }

    const aggregate = this.model.aggregates.find(
      (a) => a.type === args.type && a.name === args.name
    );

    if (!aggregate) {
      return {
        content: [
          {
            type: 'text',
            text: `Aggregate not found: ${args.type} "${args.name}"`,
          },
        ],
      };
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(aggregate, null, 2),
        },
      ],
    };
  }

  /**
   * Handle query_dependencies tool
   */
  private handleQueryDependencies(args: {
    aggregateName: string;
  }): { content: Array<{ type: string; text: string }> } {
    if (!this.model) {
      return {
        content: [{ type: 'text', text: 'Error: Model not loaded' }],
      };
    }

    const aggregate = this.model.aggregates.find(
      (a) => a.name === args.aggregateName
    );

    if (!aggregate) {
      return {
        content: [
          {
            type: 'text',
            text: `Aggregate not found: "${args.aggregateName}"`,
          },
        ],
      };
    }

    // What this aggregate depends on
    const dependsOn = aggregate.dependencies;

    // What depends on this aggregate
    const dependedOnBy = this.model.aggregates
      .filter((a) => a.dependencies.includes(args.aggregateName))
      .map((a) => a.name);

    const result = {
      aggregate: args.aggregateName,
      dependsOn,
      dependedOnBy,
    };

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  }

  /**
   * Handle get_model_stats tool
   */
  private handleGetModelStats(): {
    content: Array<{ type: string; text: string }>;
  } {
    if (!this.model) {
      return {
        content: [{ type: 'text', text: 'Error: Model not loaded' }],
      };
    }

    const screenCount = this.model.aggregates.filter(
      (a) => a.type === 'Screen' || a.type === 'View'
    ).length;
    const serviceCount = this.model.aggregates.filter(
      (a) => a.type === 'Service'
    ).length;
    const modelCount = this.model.aggregates.filter(
      (a) => a.type === 'Model'
    ).length;

    const allFiles = new Set<string>();
    for (const aggregate of this.model.aggregates) {
      for (const file of aggregate.files) {
        allFiles.add(file);
      }
    }

    const stats = {
      totalAggregates: this.model.aggregates.length,
      aggregatesByType: {
        Screen: screenCount,
        Service: serviceCount,
        Model: modelCount,
      },
      totalFiles: allFiles.size,
      lastUpdated: this.model.lastUpdated,
      projectPath: this.model.projectPath,
    };

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(stats, null, 2),
        },
      ],
    };
  }

  /**
   * Start the MCP server
   */
  async run(): Promise<void> {
    // Load model on startup
    this.loadProjectModel();

    const transport = new StdioServerTransport();
    await this.server.connect(transport);

    console.error('DDD Swift MCP server running on stdio');
  }
}

// Start the server
const server = new SwiftDDDServer();
server.run().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});
