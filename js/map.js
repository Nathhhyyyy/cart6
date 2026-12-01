const mapData = DB.getMapData();
const svg = $('#campusMap');
const gateSelect = $('#gateSelect');
const directionsDiv = $('#directions');
let selectedGate = 'main';
let selectedStall = null;

// Dijkstra's algorithm for shortest path
function dijkstra(startId, endId) {
  const nodes = mapData.nodes;
  const paths = mapData.paths;
  const distances = {};
  const previous = {};
  const queue = [];
  
  Object.keys(nodes).forEach(id => {
    distances[id] = Infinity;
    queue.push(id);
  });
  distances[startId] = 0;
  
  while (queue.length > 0) {
    queue.sort((a, b) => distances[a] - distances[b]);
    const current = queue.shift();
    
    if (current === endId) break;
    if (distances[current] === Infinity) break;
    
    // Find neighbors
    const neighbors = paths.filter(p => p[0] === current || p[1] === current);
    neighbors.forEach(path => {
      const neighbor = path[0] === current ? path[1] : path[0];
      if (!queue.includes(neighbor)) return;
      
      const [x1, y1] = nodes[current];
      const [x2, y2] = nodes[neighbor];
      const dist = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
      const alt = distances[current] + dist;
      
      if (alt < distances[neighbor]) {
        distances[neighbor] = alt;
        previous[neighbor] = current;
      }
    });
  }
  
  // Reconstruct path
  const path = [];
  let current = endId;
  while (current !== undefined) {
    path.unshift(current);
    current = previous[current];
  }
  
  return path;
}

// Generate turn-by-turn directions
function generateDirections(path, stallWhere) {
  if (path.length < 2) return [];
  
  const steps = [];
  for (let i = 0; i < path.length - 1; i++) {
    const current = mapData.nodes[path[i]];
    const next = mapData.nodes[path[i + 1]];
    const [cx, cy] = current;
    const [nx, ny] = next;
    
    if (i === 0) {
      steps.push(`Start at ${current[2]}`);
    } else {
      const prev = mapData.nodes[path[i - 1]];
      const [px, py] = prev;
      
      // Calculate direction using cross product
      const v1x = cx - px;
      const v1y = cy - py;
      const v2x = nx - cx;
      const v2y = ny - cy;
      
      const cross = v1x * v2y - v1y * v2x;
      
      if (Math.abs(cross) < 0.1) {
        steps.push(`Continue straight to ${next[2]}`);
      } else if (cross > 0) {
        steps.push(`Turn right toward ${next[2]}`);
      } else {
        steps.push(`Turn left toward ${next[2]}`);
      }
    }
  }
  
  steps.push(stallWhere || 'Arrive at destination');
  return steps;
}

// Render the map
function renderMap() {
  svg.innerHTML = '';
  
  // Draw buildings
  mapData.buildings.forEach(([label, x, y, w, h]) => {
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', x);
    rect.setAttribute('y', y);
    rect.setAttribute('width', w);
    rect.setAttribute('height', h);
    rect.setAttribute('fill', '#e8e8e8');
    rect.setAttribute('stroke', '#999');
    rect.setAttribute('stroke-width', '2');
    svg.appendChild(rect);
    
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', x + w / 2);
    text.setAttribute('y', y + h / 2);
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('dominant-baseline', 'middle');
    text.setAttribute('font-size', '12');
    text.textContent = label;
    svg.appendChild(text);
  });
  
  // Draw paths
  mapData.paths.forEach(([nodeA, nodeB]) => {
    const [x1, y1] = mapData.nodes[nodeA];
    const [x2, y2] = mapData.nodes[nodeB];
    
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1);
    line.setAttribute('y1', y1);
    line.setAttribute('x2', x2);
    line.setAttribute('y2', y2);
    line.setAttribute('stroke', '#ccc');
    line.setAttribute('stroke-width', '3');
    svg.appendChild(line);
  });
  
  // Draw gates
  mapData.gates.forEach(gateId => {
    const [x, y, name] = mapData.nodes[gateId];
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', x);
    circle.setAttribute('cy', y);
    circle.setAttribute('r', 12);
    circle.setAttribute('fill', gateId === selectedGate ? '#1f5fd0' : '#666');
    circle.setAttribute('stroke', '#fff');
    circle.setAttribute('stroke-width', '2');
    circle.style.cursor = 'pointer';
    circle.onclick = () => {
      selectedGate = gateId;
      gateSelect.value = gateId;
      renderMap();
      if (selectedStall) showDirections();
    };
    svg.appendChild(circle);
    
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', x);
    text.setAttribute('y', y - 18);
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('font-size', '11');
    text.textContent = name;
    svg.appendChild(text);
  });
  
  // Draw businesses as pins
  const businesses = DB.getBusinesses().filter(b => b.status === 'approved');
  businesses.forEach((b, idx) => {
    if (!b.map_x || !b.map_y) return;
    
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', b.map_x);
    circle.setAttribute('cy', b.map_y);
    circle.setAttribute('r', selectedStall === b.id ? 12 : 8);
    circle.setAttribute('fill', selectedStall === b.id ? '#14231f' : '#e4572e');
    circle.setAttribute('stroke', '#fff');
    circle.setAttribute('stroke-width', '2');
    circle.style.cursor = 'pointer';
    circle.onclick = () => {
      selectedStall = b.id;
      renderMap();
      showDirections(b);
    };
    svg.appendChild(circle);
    
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', b.map_x);
    text.setAttribute('y', b.map_y - 14);
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('font-size', '10');
    text.textContent = idx + 1;
    svg.appendChild(text);
  });
  
  // Draw route if stall selected
  if (selectedStall) {
    const business = businesses.find(b => b.id === selectedStall);
    if (business && business.near_node) {
      const path = dijkstra(selectedGate, business.near_node);
      if (path.length > 1) {
        for (let i = 0; i < path.length - 1; i++) {
          const [x1, y1] = mapData.nodes[path[i]];
          const [x2, y2] = mapData.nodes[path[i + 1]];
          
          const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
          line.setAttribute('x1', x1);
          line.setAttribute('y1', y1);
          line.setAttribute('x2', x2);
          line.setAttribute('y2', y2);
          line.setAttribute('stroke', '#1f5fd0');
          line.setAttribute('stroke-width', '4');
          line.setAttribute('stroke-dasharray', '8,4');
          svg.appendChild(line);
        }
        
        // Dashed line to stall
        const [lastX, lastY] = mapData.nodes[path[path.length - 1]];
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', lastX);
        line.setAttribute('y1', lastY);
        line.setAttribute('x2', business.map_x);
        line.setAttribute('y2', business.map_y);
        line.setAttribute('stroke', '#1f5fd0');
        line.setAttribute('stroke-width', '3');
        line.setAttribute('stroke-dasharray', '4,4');
        svg.appendChild(line);
      }
    }
  }
}

function showDirections(business) {
  if (!business) {
    const b = DB.getBusinesses().find(b => b.id === selectedStall);
    if (b) business = b;
  }
  
  if (!business || !business.near_node) {
    directionsDiv.innerHTML = '<p class="s">Select a business to see directions</p>';
    return;
  }
  
  const path = dijkstra(selectedGate, business.near_node);
  const steps = generateDirections(path, business.where || business.name);
  
  directionsDiv.innerHTML = `
    <h3>Directions to ${business.name}</h3>
    <ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol>
    <p class="s">Open: ${business.open_time || 'N/A'} - ${business.close_time || 'N/A'}</p>
  `;
}

gateSelect.addEventListener('change', () => {
  selectedGate = gateSelect.value;
  renderMap();
  if (selectedStall) showDirections();
});

// Admin mode tap-to-place
svg.addEventListener('click', (e) => {
  const user = getUser();
  if (!user || !user.isAdmin) return;
  
  const rect = svg.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * mapData.width;
  const y = ((e.clientY - rect.top) / rect.height) * mapData.height;
  
  toast(`Coordinates: ${Math.round(x)}, ${Math.round(y)}`);
  
  // Find nearest node
  let nearestNode = null;
  let nearestDist = Infinity;
  Object.entries(mapData.nodes).forEach(([id, [nx, ny]]) => {
    const dist = Math.sqrt((x - nx) ** 2 + (y - ny) ** 2);
    if (dist < nearestDist) {
      nearestDist = dist;
      nearestNode = id;
    }
  });
  
  if (nearestNode) {
    toast(`Nearest node: ${mapData.nodes[nearestNode][2]} (${nearestNode})`);
  }
});

renderMap();
