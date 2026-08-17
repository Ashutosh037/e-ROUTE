const hpBusRoutesLastUpdated = '16 August 2026';
const hpBusRoutes = [
  { from: 'Hamirpur', to: 'Mandi', priceMin: 190, priceMax: 220, durationMin: 240, type: 'intercity' },
  { from: 'Hamirpur', to: 'Dharamshala', priceMin: 200, priceMax: 240, durationMin: 210, type: 'intercity' },
  { from: 'Hamirpur', to: 'Shimla', priceMin: 150, priceMax: 370, durationMin: 245, type: 'intercity' },
  { from: 'Hamirpur', to: 'Kullu', priceMin: 351, priceMax: 351, durationMin: 294, type: 'intercity' },
  { from: 'Hamirpur', to: 'Chamba', priceMin: 449, priceMax: 449, durationMin: 424, type: 'intercity' },
  { from: 'Hamirpur', to: 'Kangra', priceMin: 183, priceMax: 200, durationMin: 135, type: 'intercity' },
  { from: 'Hamirpur', to: 'Bilaspur', priceMin: 168, priceMax: 168, durationMin: 170, type: 'intercity' },
  { from: 'Mandi', to: 'Dharamshala', priceMin: 280, priceMax: 340, durationMin: 300, type: 'intercity' },
  { from: 'Kullu', to: 'Manali', priceMin: 170, priceMax: 250, durationMin: 90, type: 'intercity' },
  { from: 'Shimla', to: 'Solan', priceMin: 118, priceMax: 267, durationMin: 60, type: 'intercity' },
  { from: 'Shimla', to: 'Nahan', priceMin: 340, priceMax: 340, durationMin: 255, type: 'intercity' },
  { from: 'Shimla', to: 'Reckong Peo', priceMin: 600, priceMax: 600, durationMin: 450, type: 'intercity' },
  // Seasonal: this route closes during heavy winter snowfall (high mountain passes).
  { from: 'Manali', to: 'Keylong', priceMin: 150, priceMax: 220, durationMin: 330, type: 'intercity' },
  { from: 'Hamirpur', to: 'Una', priceMin: 147, priceMax: 200, durationMin: 165, type: 'intercity' },
  { from: 'Una', to: 'Dharamshala', priceMin: 180, priceMax: 270, durationMin: 285, type: 'intercity' },
  { from: 'Una', to: 'Shimla', priceMin: 297, priceMax: 393, durationMin: 354, type: 'intercity' },
  { from: 'Dharamshala', to: 'Kullu', priceMin: 508, priceMax: 508, durationMin: 390, type: 'intercity' },
  { from: 'Chamba', to: 'Bilaspur', priceMin: 430, priceMax: 600, durationMin: 584, type: 'intercity' },
  { from: 'Chamba', to: 'Jassur', priceMin: 220, priceMax: 320, durationMin: 112, type: 'intercity' },
  { from: 'Jassur', to: 'Kullu', priceMin: 400, priceMax: 600, durationMin: 406, type: 'intercity' },
  { from: 'Bilaspur', to: 'Una', priceMin: 235, priceMax: 244, durationMin: 290, type: 'intercity' },
  { from: 'Mandi', to: 'Shimla', priceMin: 150, priceMax: 400, durationMin: 300, type: 'intercity' },
  { from: 'Shimla', to: 'Chamba', priceMin: 500, priceMax: 850, durationMin: 800, type: 'intercity' },
  { from: 'Bilaspur', to: 'Shimla', priceMin: 215, priceMax: 400, durationMin: 235, type: 'intercity' },
  { from: 'Shimla', to: 'Kullu', priceMin: 360, priceMax: 535, durationMin: 400, type: 'intercity' },
  { from: 'Shimla', to: 'Dharamshala', priceMin: 400, priceMax: 595, durationMin: 580, type: 'intercity' },
  { from: 'Mandi', to: 'Kullu', priceMin: 210, priceMax: 300, durationMin: 65, type: 'intercity' },
  { from: 'Mandi', to: 'Bilaspur', priceMin: 150, priceMax: 300, durationMin: 100, type: 'intercity' },

  { from: 'Mandi', to: 'Chamba', priceMin: 530, priceMax: 551, durationMin: 660, type: 'intercity' },
  { from: 'Mandi', to: 'Manali', priceMin: 150, priceMax: 800, durationMin: 180, type: 'intercity' },
  { from: 'Chamba', to: 'Dharamshala', priceMin: 340, priceMax: 487, durationMin: 390, type: 'intercity' },
  { from: 'Chamba', to: 'Dalhousie', priceMin: 180, priceMax: 260, durationMin: 30, type: 'intercity' },
  { from: 'Shimla', to: 'Manali', priceMin: 635, priceMax: 999, durationMin: 480, type: 'intercity' },
  { from: 'Dharamshala', to: 'Manali', priceMin: 400, priceMax: 600, durationMin: 378, type: 'intercity' },
  { from: 'Dharamshala', to: 'McLeodganj', priceMin: 20, priceMax: 50, durationMin: 50, type: 'local' },
  { from: 'Dharamshala', to: 'Palampur', priceMin: 75, priceMax: 75, durationMin: 175, type: 'local' },
];


const hpHubNames = [...new Set(hpBusRoutes.flatMap((r) => [r.from, r.to]))];


function normalizeForMatch(str) {
  return str.toLowerCase().replace(/[^a-z]/g, '');
}

function matchHpHub(placeText) {
  if (!placeText) return null;

  const primary = normalizeForMatch(placeText.split(',')[0]);
  const primaryMatches = hpHubNames.filter((hub) => primary.includes(normalizeForMatch(hub)));
  if (primaryMatches.length > 0) {
    return primaryMatches.sort((a, b) => b.length - a.length)[0];
  }

  const full = normalizeForMatch(placeText);
  const fullMatches = hpHubNames.filter((hub) => full.includes(normalizeForMatch(hub)));
  if (fullMatches.length > 0) {
    return fullMatches.sort((a, b) => b.length - a.length)[0];
  }

  return null;
}

// Builds an undirected graph from the route list — buses run both ways.
function buildHpGraph(routes) {
  const graph = {};
  routes.forEach((r) => {
    const avgPrice = Math.round((r.priceMin + r.priceMax) / 2);
    if (!graph[r.from]) graph[r.from] = [];
    if (!graph[r.to]) graph[r.to] = [];
    graph[r.from].push({ to: r.to, price: avgPrice, duration: r.durationMin, route: r });
    graph[r.to].push({ to: r.from, price: avgPrice, duration: r.durationMin, route: r });
  });
  return graph;
}


function findHpPath(graph, start, end, weightKey) {
  const dist = {};
  const prev = {};
  Object.keys(graph).forEach((n) => (dist[n] = Infinity));
  if (!(start in graph)) return null;
  dist[start] = 0;
  const unvisited = new Set(Object.keys(graph));

  while (unvisited.size > 0) {
    let u = null;
    unvisited.forEach((n) => {
      if (u === null || dist[n] < dist[u]) u = n;
    });
    if (u === null || dist[u] === Infinity) break;
    unvisited.delete(u);
    if (u === end) break;

    (graph[u] || []).forEach((edge) => {
      const alt = dist[u] + edge[weightKey];
      if (alt < dist[edge.to]) {
        dist[edge.to] = alt;
        prev[edge.to] = { node: u, edge };
      }
    });
  }

  if (dist[end] === undefined || dist[end] === Infinity) return null;

  const legs = [];
  let cur = end;
  while (cur !== start) {
    const p = prev[cur];
    if (!p) return null;
    legs.unshift({ from: p.node, to: cur, edge: p.edge });
    cur = p.node;
  }
  return legs;
}


function findHpBusJourney(pickupText, destinationText) {
  const startHub = matchHpHub(pickupText);
  const endHub = matchHpHub(destinationText);
  if (!startHub || !endHub || startHub === endHub) return null;

  const graph = buildHpGraph(hpBusRoutes);
  const cheapest = findHpPath(graph, startHub, endHub, 'price');
  const fastest = findHpPath(graph, startHub, endHub, 'duration');

  if (!cheapest && !fastest) return null;

  return { cheapest, fastest, startHub, endHub };
}
