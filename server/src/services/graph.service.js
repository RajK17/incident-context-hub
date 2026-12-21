/** Pure graph helpers. A "graph" is a Map from service id to the ids it depends on. */

export function buildGraph(services) {
  return new Map(services.map((s) => [String(s._id), (s.dependsOn ?? []).map(String)]));
}

/** Flips every edge, turning "depends on" into "is depended on by". */
export function reverseGraph(graph) {
  const reversed = new Map([...graph.keys()].map((id) => [id, []]));
  for (const [id, dependencies] of graph) {
    for (const dependency of dependencies) reversed.get(dependency)?.push(id);
  }
  return reversed;
}

/** Breadth-first walk. The visited set reports each node once, at its shortest depth. */
export function walk(graph, startId, maxDepth = Infinity) {
  const visited = new Set([String(startId)]);
  const found = [];
  let frontier = [String(startId)];
  for (let depth = 1; depth <= maxDepth && frontier.length > 0; depth += 1) {
    frontier = frontier.flatMap((id) => graph.get(id) ?? []).filter((id) => !visited.has(id));
    frontier = [...new Set(frontier)];
    for (const id of frontier) {
      visited.add(id);
      found.push({ id, depth });
    }
  }
  return found;
}

/** True if giving serviceId these dependencies would let it reach itself. */
export function createsCycle(graph, serviceId, dependencyIds) {
  const id = String(serviceId);
  return dependencyIds
    .map(String)
    .some((dependency) => dependency === id || walk(graph, dependency).some((n) => n.id === id));
}
