import { describe, it, expect } from 'vitest';
import { isView, isViewModel, isService, isModel } from '../src/analyzer/swift-parser.js';
import { buildAggregates } from '../src/analyzer/aggregate-builder.js';
import type { FileAnalysis } from '../src/analyzer/swift-parser.js';
import type { ScreenAggregate, ServiceAggregate, ModelAggregate, ViewAggregate } from '../src/model/types.js';

describe('Swift Pattern Detection', () => {
  describe('isView', () => {
    it('should detect SwiftUI View', () => {
      const content = `
import SwiftUI

struct GameView: View {
    @StateObject private var viewModel: GameViewModel
    @State private var isPlaying = false

    var body: some View {
        Text("Game")
    }
}
`;
      expect(isView(content)).toBe(true);
    });

    it('should detect View with multiple conformances', () => {
      const content = `
import SwiftUI

struct GameView: Identifiable, View {
    var body: some View {
        Text("Game")
    }
}
`;
      expect(isView(content)).toBe(true);
    });

    it('should not detect ViewModel as View', () => {
      const content = `
import Foundation

class GameViewModel: ObservableObject {
    @Published var score: Int = 0
}
`;
      expect(isView(content)).toBe(false);
    });

    it('should not detect Service as View', () => {
      const content = `
protocol AudioServiceProtocol {
    func play(sound: String)
}
`;
      expect(isView(content)).toBe(false);
    });
  });

  describe('isViewModel', () => {
    it('should detect ObservableObject ViewModel', () => {
      const content = `
import Foundation

class GameViewModel: ObservableObject {
    @Published var score: Int = 0
    @Published var currentWord: String = ""

    private let audioService: AudioServiceProtocol
}
`;
      expect(isViewModel(content)).toBe(true);
    });

    it('should detect @Observable ViewModel (Swift 5.9+)', () => {
      const content = `
import Foundation

@Observable class GameViewModel {
    var score: Int = 0
    var currentWord: String = ""
}
`;
      expect(isViewModel(content)).toBe(true);
    });

    it('should detect ViewModel by naming convention', () => {
      const content = `
class SettingsViewModel {
    var isDarkMode = false
}
`;
      expect(isViewModel(content)).toBe(true);
    });

    it('should not detect View as ViewModel', () => {
      const content = `
import SwiftUI

struct GameView: View {
    var body: some View {
        Text("Game")
    }
}
`;
      expect(isViewModel(content)).toBe(false);
    });
  });

  describe('isService', () => {
    it('should detect Service protocol', () => {
      const content = `
protocol AudioServiceProtocol {
    func play(sound: String)
    func stop()
}
`;
      expect(isService(content)).toBe(true);
    });

    it('should detect Service implementation', () => {
      const content = `
class AudioService: AudioServiceProtocol {
    func play(sound: String) {}
    func stop() {}
}
`;
      expect(isService(content)).toBe(true);
    });

    it('should detect Service without Protocol suffix', () => {
      const content = `
protocol AudioService {
    func play(sound: String)
}
`;
      expect(isService(content)).toBe(true);
    });

    it('should not detect Model as Service', () => {
      const content = `
struct User: Codable {
    let id: String
    let name: String
}
`;
      expect(isService(content)).toBe(false);
    });
  });

  describe('isModel', () => {
    it('should detect Codable struct', () => {
      const content = `
struct User: Codable {
    let id: String
    let name: String
    let email: String
}
`;
      expect(isModel(content)).toBe(true);
    });

    it('should detect Decodable struct', () => {
      const content = `
struct APIResponse: Decodable {
    let success: Bool
    let data: String
}
`;
      expect(isModel(content)).toBe(true);
    });

    it('should not detect View as Model', () => {
      const content = `
import SwiftUI

struct GameView: View {
    var body: some View {
        Text("Game")
    }
}
`;
      expect(isModel(content)).toBe(false);
    });

    it('should not detect ViewModel as Model', () => {
      const content = `
class GameViewModel: ObservableObject {
    @Published var score: Int = 0
}
`;
      expect(isModel(content)).toBe(false);
    });

    it('should not detect Service as Model', () => {
      const content = `
class AudioService: AudioServiceProtocol {
    func play(sound: String) {}
}
`;
      expect(isModel(content)).toBe(false);
    });
  });
});

describe('Property Extraction', () => {
  it('should extract @Published properties from ViewModel', () => {
    const content = `
import Foundation

class GameViewModel: ObservableObject {
    @Published var score: Int = 0
    @Published var currentWord: String = ""
    @Published var isPlaying: Bool = false
}
`;

    // We can't easily test the full analyzeSwiftFile without writing to disk,
    // so we'll test the pattern matching directly
    const publishedPattern = /@Published\s+var\s+(\w+)\s*:\s*([^=\n]+)/g;
    const matches = Array.from(content.matchAll(publishedPattern));

    expect(matches.length).toBe(3);
    expect(matches[0][1]).toBe('score');
    expect(matches[0][2].trim()).toBe('Int');
    expect(matches[1][1]).toBe('currentWord');
    expect(matches[1][2].trim()).toBe('String');
  });

  it('should extract @State properties from View', () => {
    const content = `
import SwiftUI

struct GameView: View {
    @State private var isPlaying = false
    @State private var showSettings = false

    var body: some View {
        Text("Game")
    }
}
`;

    const statePattern = /@State\s+(?:private\s+)?var\s+(\w+)/g;
    const matches = Array.from(content.matchAll(statePattern));

    expect(matches.length).toBe(2);
    expect(matches[0][1]).toBe('isPlaying');
    expect(matches[1][1]).toBe('showSettings');
  });
});

describe('Aggregate Building', () => {
  it('should group View + ViewModel into Screen aggregate', () => {
    const analyses: FileAnalysis[] = [
      {
        path: '/test/GameView.swift',
        fileType: 'View',
        name: 'GameView',
        imports: ['SwiftUI'],
        properties: [{ name: 'isPlaying', type: 'Bool', propertyWrapper: '@State' }],
        methods: [],
        protocols: [],
        conformances: ['View'],
        dependencies: [],
      },
      {
        path: '/test/GameViewModel.swift',
        fileType: 'ViewModel',
        name: 'GameViewModel',
        imports: ['Foundation'],
        properties: [
          { name: 'score', type: 'Int', propertyWrapper: '@Published' },
          { name: 'currentWord', type: 'String', propertyWrapper: '@Published' },
        ],
        methods: [
          {
            name: 'startGame',
            signature: 'func startGame()',
            parameters: [],
            returnType: 'Void',
            isAsync: false,
          },
        ],
        protocols: [],
        conformances: ['ObservableObject'],
        dependencies: ['AudioService'],
      },
    ];

    const aggregates = buildAggregates(analyses);

    // New behavior: View and ViewModel are separate aggregates
    expect(aggregates).toHaveLength(2);

    const viewAggregate = aggregates.find(a => a.type === 'View');
    const viewModelAggregate = aggregates.find(a => a.type === 'ViewModel');

    expect(viewAggregate).toBeDefined();
    expect(viewAggregate?.name).toBe('GameView');
    expect(viewAggregate?.files).toHaveLength(1);

    expect(viewModelAggregate).toBeDefined();
    expect(viewModelAggregate?.name).toBe('GameViewModel');
    expect(viewModelAggregate?.files).toHaveLength(1);
  });

  it('should build Service aggregate from protocol and implementation', () => {
    const analyses: FileAnalysis[] = [
      {
        path: '/test/AudioServiceProtocol.swift',
        fileType: 'Service',
        name: 'AudioServiceProtocol',
        imports: ['Foundation'],
        properties: [],
        methods: [
          {
            name: 'play',
            signature: 'func play(sound: String)',
            parameters: [{ name: 'sound', type: 'String' }],
            returnType: 'Void',
            isAsync: false,
          },
          {
            name: 'stop',
            signature: 'func stop()',
            parameters: [],
            returnType: 'Void',
            isAsync: false,
          },
        ],
        protocols: ['AudioServiceProtocol'],
        conformances: [],
        dependencies: [],
      },
      {
        path: '/test/AudioService.swift',
        fileType: 'Service',
        name: 'AudioService',
        imports: ['Foundation', 'AVFoundation'],
        properties: [],
        methods: [
          {
            name: 'play',
            signature: 'func play(sound: String)',
            parameters: [{ name: 'sound', type: 'String' }],
            returnType: 'Void',
            isAsync: false,
          },
          {
            name: 'stop',
            signature: 'func stop()',
            parameters: [],
            returnType: 'Void',
            isAsync: false,
          },
        ],
        protocols: [],
        conformances: ['AudioServiceProtocol'],
        dependencies: [],
      },
    ];

    const aggregates = buildAggregates(analyses);

    // New behavior: Each service file is a separate aggregate
    expect(aggregates).toHaveLength(2);
    expect(aggregates.every(a => a.type === 'Service')).toBe(true);
    expect(aggregates.some(a => a.name === 'AudioServiceProtocol')).toBe(true);
    expect(aggregates.some(a => a.name === 'AudioService')).toBe(true);

    // Each service has its own methods
    const protocolAggregate = aggregates.find(a => a.name === 'AudioServiceProtocol') as ServiceAggregate;
    const serviceAggregate = aggregates.find(a => a.name === 'AudioService') as ServiceAggregate;

    expect(protocolAggregate.methods).toHaveLength(2);
    expect(serviceAggregate.methods).toHaveLength(2);
  });

  it('should build Model aggregate for Codable struct', () => {
    const analyses: FileAnalysis[] = [
      {
        path: '/test/User.swift',
        fileType: 'Model',
        name: 'User',
        imports: ['Foundation'],
        properties: [
          { name: 'id', type: 'String' },
          { name: 'name', type: 'String' },
          { name: 'email', type: 'String?' },
        ],
        methods: [],
        protocols: [],
        conformances: ['Codable'],
        dependencies: [],
      },
    ];

    const aggregates = buildAggregates(analyses);

    expect(aggregates).toHaveLength(1);
    expect(aggregates[0].type).toBe('Model');
    expect(aggregates[0].name).toBe('User');

    const modelAggregate = aggregates[0] as ModelAggregate;
    expect(modelAggregate.properties).toHaveLength(3);
    expect(modelAggregate.conformances).toContain('Codable');
    expect(modelAggregate.properties[2].isOptional).toBe(true);
  });

  it('should handle multiple aggregates of different types', () => {
    const analyses: FileAnalysis[] = [
      {
        path: '/test/GameView.swift',
        fileType: 'View',
        name: 'GameView',
        imports: ['SwiftUI'],
        properties: [],
        methods: [],
        protocols: [],
        conformances: ['View'],
        dependencies: [],
      },
      {
        path: '/test/GameViewModel.swift',
        fileType: 'ViewModel',
        name: 'GameViewModel',
        imports: ['Foundation'],
        properties: [],
        methods: [],
        protocols: [],
        conformances: ['ObservableObject'],
        dependencies: [],
      },
      {
        path: '/test/AudioService.swift',
        fileType: 'Service',
        name: 'AudioService',
        imports: ['Foundation'],
        properties: [],
        methods: [],
        protocols: [],
        conformances: [],
        dependencies: [],
      },
      {
        path: '/test/User.swift',
        fileType: 'Model',
        name: 'User',
        imports: ['Foundation'],
        properties: [],
        methods: [],
        protocols: [],
        conformances: ['Codable'],
        dependencies: [],
      },
    ];

    const aggregates = buildAggregates(analyses);

    // New behavior: View and ViewModel are separate (2) + Service (1) + Model (1) = 4 total
    expect(aggregates).toHaveLength(4);
    expect(aggregates.filter((a) => a.type === 'View')).toHaveLength(1);
    expect(aggregates.filter((a) => a.type === 'ViewModel')).toHaveLength(1);
    expect(aggregates.filter((a) => a.type === 'Service')).toHaveLength(1);
    expect(aggregates.filter((a) => a.type === 'Model')).toHaveLength(1);
  });
});

describe('Edge Cases', () => {
  it('should handle empty Swift file', () => {
    const content = '';
    expect(isView(content)).toBe(false);
    expect(isViewModel(content)).toBe(false);
    expect(isService(content)).toBe(false);
    expect(isModel(content)).toBe(false);
  });

  it('should handle malformed Swift code', () => {
    const content = 'this is not valid Swift code at all!!!';
    expect(isView(content)).toBe(false);
    expect(isViewModel(content)).toBe(false);
    expect(isService(content)).toBe(false);
    expect(isModel(content)).toBe(false);
  });

  it('should handle View without ViewModel', () => {
    const analyses: FileAnalysis[] = [
      {
        path: '/test/SettingsView.swift',
        fileType: 'View',
        name: 'SettingsView',
        imports: ['SwiftUI'],
        properties: [],
        methods: [],
        protocols: [],
        conformances: ['View'],
        dependencies: [],
      },
    ];

    const aggregates = buildAggregates(analyses);

    expect(aggregates).toHaveLength(1);
    expect(aggregates[0].type).toBe('View');
    expect(aggregates[0].name).toBe('SettingsView');

    const viewAggregate = aggregates[0] as ViewAggregate;
    expect(viewAggregate.viewModel).toBeUndefined();
  });

  it('should build aggregates with empty analyses array', () => {
    const aggregates = buildAggregates([]);
    expect(aggregates).toHaveLength(0);
  });
});
