// All page copy lives here so it can be edited without touching components.
export const BRAND = 'vektor'

export const hero = {
  line1: 'Autonomous LiDAR inspection platform.',
  line2: 'Accuracy that protects critical infrastructure.',
}

// `k: true` marks words that resolve to full ink during the reveal.
export const intro = [
  ['Finding', false], ['fractures,', true], ['distortion', true], ['and', false],
  ['hidden', true], ['weak points', true], ['long', false], ['before', false],
  ['they', false], ['turn', false], ['into', false], ['outages.', false],
]

export const payload = {
  label: 'PAYLOAD',
  p1: 'Built around a survey-grade LiDAR and RGB sensor module.',
  p2: 'Each flight records dense point clouds at up to 240,000 points per second, with five returns captured from every pulse.',
}

export const stats = [
  { key: 'RETURNS', value: '5 returns', label: 'MAX RETURNS' },
  { key: 'ACCURACY', value: '±2 cm', label: 'DETECTION ACCURACY' },
  { key: 'RANGE', value: '450 m', label: 'MAX RANGE' },
]

export const solutions = [
  {
    name: 'Energy',
    p1: 'Transmission lines, turbines and solar fields stretch across terrain that field teams can no longer cover efficiently.',
    p2: 'Airborne LiDAR removes the climbing risk and shrinks inspection cycles from weeks down to hours.',
    stat: { label: 'COVERAGE', value: '360°' },
    tags: ['WIND TURBINES', 'SOLAR FARMS', 'POWER LINES', 'SUBSTATIONS'],
  },
  {
    name: 'Infrastructure',
    p1: 'Bridges, tunnels and dams age quietly. Millimetre-level change detection shows where stress is building up.',
    p2: 'Repeatable flight paths produce comparable scans, season after season, without closing a single lane.',
    stat: { label: 'ACCURACY', value: '±2 cm' },
    tags: ['BRIDGES', 'TUNNELS', 'DAMS', 'RAILWAYS'],
  },
  {
    name: 'Industry',
    p1: 'Refineries, stacks and storage tanks are scanned while operations keep running at full capacity.',
    p2: 'Digital twins are updated after every flight, ready for maintenance planning and compliance audits.',
    stat: { label: 'DOWNTIME', value: '0 h' },
    tags: ['REFINERIES', 'STACKS', 'TANK FARMS', 'MINES'],
  },
  {
    name: 'Geospatial',
    p1: 'Multi-return pulses cut through dense canopy to model the bare earth hidden beneath vegetation.',
    p2: 'Survey-ready terrain models are delivered in the coordinate system your team already works in.',
    stat: { label: 'RETURNS', value: '5×' },
    tags: ['TERRAIN', 'FORESTRY', 'CORRIDORS', 'VOLUMES'],
  },
]

export const capabilities = [
  { name: 'Scan', value: '360°', text: 'Sees in every direction at once, mapping roofs, pylons and tree cover on a single sweep of the site.' },
  { name: 'Connection', value: '7 km', text: 'A secured long-range radio streams the growing model back to the operator while the drone is still flying.' },
  { name: 'Compactness', value: '42 cm', text: 'Packs into a backpack-sized case and is airborne a few minutes after you open it.' },
]

export const software = {
  label: 'PLATFORM',
  text: 'Upload a flight and our software cleans, classifies and measures every point, then flags anything that has moved since the last visit.',
  // terrain hotspots — x/z are terrain coordinates (see three/TerrainScan.jsx)
  points: [
    {
      id: '01',
      title: 'Structural Fault Zone',
      text: 'Surface deformation flagged over a 38 m² area. Confidence threshold passed at 91%.',
      risk: 'Moderate',
      level: 2,
      confidence: 91,
      status: 'Caution advised',
      x: -2.6,
      z: -1.6,
    },
    {
      id: '02',
      title: 'Sediment Drift',
      text: 'Slow movement of loose material along the drainage channel. Inside the normal seasonal range.',
      risk: 'Low',
      level: 1,
      confidence: 76,
      status: 'Monitoring only',
      x: -5,
      z: 3.4,
    },
    {
      id: '03',
      title: 'Erosion Scarp',
      text: 'Exposed cut face pulling back along the upper ridge. Material loss measured at 3 cm per week.',
      risk: 'Moderate',
      level: 2,
      confidence: 71,
      status: 'Re-survey in 14 days',
      x: 5.2,
      z: -6,
    },
  ],
}

export const nav = [
  { id: 'hero', label: 'Overview' },
  { id: 'intro', label: 'Mission' },
  { id: 'payload', label: 'Payload' },
  { id: 'tech', label: 'Tech' },
  { id: 'solutions', label: 'Solutions' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'software', label: 'Software' },
]
