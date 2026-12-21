import { buildGraph, createsCycle, reverseGraph, walk } from '../../src/services/graph.service.js';

// web -> api -> db, web -> db
const graph = buildGraph([
  { _id: 'web', dependsOn: ['api', 'db'] },
  { _id: 'api', dependsOn: ['db'] },
  { _id: 'db', dependsOn: [] },
]);

describe('graph', () => {
  it('walks each node once at its shortest depth', () => {
    expect(walk(graph, 'web', 2)).toEqual([
      { id: 'api', depth: 1 },
      { id: 'db', depth: 1 },
    ]);
    expect(walk(reverseGraph(graph), 'db', 1).map((n) => n.id)).toEqual(['web', 'api']);
  });

  it('detects self, direct and indirect cycles', () => {
    expect(createsCycle(graph, 'db', ['db'])).toBe(true);
    expect(createsCycle(graph, 'db', ['web'])).toBe(true);
    expect(createsCycle(graph, 'api', ['db'])).toBe(false);
  });
});
