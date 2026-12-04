export type TransportMode = 'walk' | 'metro' | 'bus' | 'fgc' | 'mixed';

export interface LineInfo {
  code: string;
  name: string;
  color: string;
  textColor: string;
  type: 'metro' | 'fgc' | 'bus' | 'walk';
}

export const BARCELONA_LINES: Record<string, LineInfo> = {
  L1: {code: 'L1', name: 'Metro L1 (Red)', color: '#E2001A', textColor: '#FFFFFF', type: 'metro'},
  L2: {code: 'L2', name: 'Metro L2 (Purple)', color: '#9C3E96', textColor: '#FFFFFF', type: 'metro'},
  L3: {code: 'L3', name: 'Metro L3 (Green)', color: '#35A847', textColor: '#FFFFFF', type: 'metro'},
  L4: {code: 'L4', name: 'Metro L4 (Yellow)', color: '#F6B900', textColor: '#111827', type: 'metro'},
  L5: {code: 'L5', name: 'Metro L5 (Blue)', color: '#0074B8', textColor: '#FFFFFF', type: 'metro'},
  L9S: {code: 'L9S', name: 'Metro L9 Sud', color: '#F37121', textColor: '#FFFFFF', type: 'metro'},
  FGC: {code: 'FGC', name: 'FGC Ferrocarrils', color: '#7CB518', textColor: '#FFFFFF', type: 'fgc'},
  BUS: {code: 'Bus', name: 'TMB Bus', color: '#D9232E', textColor: '#FFFFFF', type: 'bus'},
  WALK: {code: 'Walk', name: 'Walking', color: '#0F4C81', textColor: '#FFFFFF', type: 'walk'},
};

export interface Landmark {
  id: string;
  name: string;
  district: string;
  category: string;
  nearestStation: string;
  lines: string[];
  // Map coordinates in 800x600 offline SVG map space
  mapX: number;
  mapY: number;
  // Approximate real-world coords for offline walking/distance calculation
  lat: number;
  lng: number;
  studentTip: string;
  sketchHint: string;
  freeOrCheap: boolean;
  entryCostLabel: string;
}

export const BARCELONA_LANDMARKS: Landmark[] = [
  {
    id: 'placa-catalunya',
    name: 'Plaça de Catalunya',
    district: 'Eixample / Ciutat Vella',
    category: 'Central Hub',
    nearestStation: 'Catalunya',
    lines: ['L1', 'L3', 'FGC'],
    mapX: 400,
    mapY: 325,
    lat: 41.387,
    lng: 2.17,
    studentTip: 'Main transit hub. You can buy or top up your T-Jove or T-Casual card at the TMB desk downstairs.',
    sketchHint: 'Circular plaza with fountains and pigeons',
    freeOrCheap: true,
    entryCostLabel: 'Free public square',
  },
  {
    id: 'sagrada-familia',
    name: 'Sagrada Família',
    district: 'Eixample',
    category: 'Modernisme Basilica',
    nearestStation: 'Sagrada Família',
    lines: ['L2', 'L5'],
    mapX: 488,
    mapY: 205,
    lat: 41.4036,
    lng: 2.1744,
    studentTip: 'Student discount tickets available online; the exterior and nearby Plaça de Gaudí lake view are completely free.',
    sketchHint: 'Tall spindly spires with a central star cross',
    freeOrCheap: true,
    entryCostLabel: 'Free outside · Student discount inside',
  },
  {
    id: 'park-guell',
    name: 'Park Güell',
    district: 'Gràcia / Carmel',
    category: 'Gaudí Park',
    nearestStation: 'Lesseps / Vallcarca',
    lines: ['L3'],
    mapX: 350,
    mapY: 112,
    lat: 41.4145,
    lng: 2.1527,
    studentTip: 'The outer forest trails & Turó de les Tres Creus viewpoint above the monumental zone are free!',
    sketchHint: 'Wavy mosaic bench, gingerbread gatehouses, or mosaic lizard',
    freeOrCheap: true,
    entryCostLabel: 'Free outer trails · Paid core',
  },
  {
    id: 'casa-batllo',
    name: 'Casa Batlló',
    district: 'Eixample',
    category: 'Modernisme House',
    nearestStation: 'Passeig de Gràcia',
    lines: ['L2', 'L3', 'L4'],
    mapX: 382,
    mapY: 274,
    lat: 41.3917,
    lng: 2.1649,
    studentTip: 'Admire the dragon-scale roof and bone balconies for free along Passeig de Gràcia.',
    sketchHint: 'Wavy roof like a dragon back and mask-shaped balconies',
    freeOrCheap: true,
    entryCostLabel: 'Free street view',
  },
  {
    id: 'la-pedrera',
    name: 'Casa Milà (La Pedrera)',
    district: 'Eixample',
    category: 'Modernisme House',
    nearestStation: 'Diagonal',
    lines: ['L3', 'L5'],
    mapX: 368,
    mapY: 235,
    lat: 41.3954,
    lng: 2.1619,
    studentTip: 'Check student rates on Tuesday evenings or enjoy the undulating stone facade from Passeig de Gràcia.',
    sketchHint: 'Rippling wavy stone facade with warrior chimneys on top',
    freeOrCheap: true,
    entryCostLabel: 'Free street view',
  },
  {
    id: 'arc-de-triomf',
    name: 'Arc de Triomf',
    district: 'Sant Pere / Eixample',
    category: 'Monument',
    nearestStation: 'Arc de Triomf',
    lines: ['L1'],
    mapX: 492,
    mapY: 312,
    lat: 41.3911,
    lng: 2.1806,
    studentTip: 'Popular free student hangout spot at sunset—walk straight down Passeig de Lluís Companys to Parc de la Ciutadella.',
    sketchHint: 'Red brick triumphal arch with wide palm promenade',
    freeOrCheap: true,
    entryCostLabel: 'Free',
  },
  {
    id: 'parc-ciutadella',
    name: 'Parc de la Ciutadella',
    district: 'Ciutat Vella',
    category: 'City Park',
    nearestStation: 'Arc de Triomf / Ciutadella',
    lines: ['L1', 'L4'],
    mapX: 525,
    mapY: 356,
    lat: 41.3881,
    lng: 2.186,
    studentTip: 'Free lawns for picnics, street musicians, and the grand Cascada Monumental fountain.',
    sketchHint: 'Grand tiered fountain arch with golden quadriga chariot',
    freeOrCheap: true,
    entryCostLabel: 'Free',
  },
  {
    id: 'barceloneta',
    name: 'Barceloneta Beach',
    district: 'La Barceloneta',
    category: 'Beachfront',
    nearestStation: 'Barceloneta',
    lines: ['L4'],
    mapX: 545,
    mapY: 468,
    lat: 41.3784,
    lng: 2.1925,
    studentTip: 'Free beach volleyball nets and boardwalk; bring your own snacks since beachfront cafes are pricey.',
    sketchHint: 'Sail-shaped W Hotel, waves, palm trees, and sandy beach',
    freeOrCheap: true,
    entryCostLabel: 'Free',
  },
  {
    id: 'catedral-barcelona',
    name: 'Barcelona Cathedral',
    district: 'Barri Gòtic',
    category: 'Gothic Landmark',
    nearestStation: 'Jaume I / Liceu',
    lines: ['L4', 'L3'],
    mapX: 432,
    mapY: 388,
    lat: 41.384,
    lng: 2.1762,
    studentTip: 'Free entry during morning and late afternoon worship hours; the cloister with 13 white geese is free then too.',
    sketchHint: 'Gothic pointed arches, twin spires, and rose window',
    freeOrCheap: true,
    entryCostLabel: 'Free morning/evening hours',
  },
  {
    id: 'mercat-boqueria',
    name: 'Mercat de la Boqueria',
    district: 'El Raval / La Rambla',
    category: 'Food Market',
    nearestStation: 'Liceu',
    lines: ['L3'],
    mapX: 388,
    mapY: 404,
    lat: 41.3817,
    lng: 2.1716,
    studentTip: 'Stalls deeper inside the market have cheaper empanadas and fresh fruit cups than the front entrance.',
    sketchHint: 'Stained-glass iron market arch over La Rambla stalls',
    freeOrCheap: true,
    entryCostLabel: 'Free to browse',
  },
  {
    id: 'macba',
    name: 'MACBA Museum',
    district: 'El Raval',
    category: 'Contemporary Art',
    nearestStation: 'Universitat / Catalunya',
    lines: ['L1', 'L2', 'L3'],
    mapX: 356,
    mapY: 372,
    lat: 41.3832,
    lng: 2.1669,
    studentTip: 'Free admission on Saturdays from 4pm to 8pm, and the sunny plaza outside is Barcelona’s famous skate spot.',
    sketchHint: 'White modernist glass facade with skaters on a wide ramp',
    freeOrCheap: true,
    entryCostLabel: 'Free Sat 4–8pm · Student rate',
  },
  {
    id: 'palau-musica',
    name: 'Palau de la Música Catalana',
    district: 'Sant Pere',
    category: 'Concert Hall',
    nearestStation: 'Urquinaona',
    lines: ['L1', 'L4'],
    mapX: 444,
    mapY: 342,
    lat: 41.3876,
    lng: 2.1753,
    studentTip: 'Look out for under-30 / student standby concert tickets often released from €10–15.',
    sketchHint: 'Ornate mosaic pillars, arched stained glass, and corner sculptures',
    freeOrCheap: false,
    entryCostLabel: 'Free exterior · Student tickets',
  },
  {
    id: 'montjuic',
    name: 'Montjuïc & Magic Fountain',
    district: 'Sants-Montjuïc',
    category: 'Hilltop & Views',
    nearestStation: 'Espanya',
    lines: ['L1', 'L3'],
    mapX: 224,
    mapY: 464,
    lat: 41.3712,
    lng: 2.1518,
    studentTip: 'MNAC museum overlooking the fountain is free every Saturday after 3pm and the first Sunday of each month!',
    sketchHint: 'Venetian twin towers leading up stairs to a domed palace',
    freeOrCheap: true,
    entryCostLabel: 'Free hill & viewpoints',
  },
  {
    id: 'camp-nou',
    name: 'Spotify Camp Nou',
    district: 'Les Corts',
    category: 'Football Stadium',
    nearestStation: 'Palau Reial / Collblanc',
    lines: ['L3', 'L5'],
    mapX: 112,
    mapY: 332,
    lat: 41.3809,
    lng: 2.1228,
    studentTip: 'Walk around the outer campus & La Masia area for free; check student pricing for the Barça Museum.',
    sketchHint: 'Giant oval football stadium bowl with pitch and floodlights',
    freeOrCheap: false,
    entryCostLabel: 'Student museum rate',
  },
  {
    id: 'hospital-sant-pau',
    name: 'Hospital de Sant Pau',
    district: 'Guinardó',
    category: 'Modernisme Complex',
    nearestStation: 'Sant Pau | Dos de Maig',
    lines: ['L5'],
    mapX: 528,
    mapY: 164,
    lat: 41.4126,
    lng: 2.1743,
    studentTip: 'Free entry on the first Sunday of every month, and 30% off for under-30s / students.',
    sketchHint: 'Red brick pavilions with colourful tiled domes and clock tower',
    freeOrCheap: true,
    entryCostLabel: 'Free 1st Sunday · Student discount',
  },
  {
    id: 'torre-glories',
    name: 'Torre Glòries',
    district: 'Poblenou / 22@',
    category: 'Modern Skyscraper',
    nearestStation: 'Glòries',
    lines: ['L1'],
    mapX: 598,
    mapY: 266,
    lat: 41.4034,
    lng: 2.1894,
    studentTip: 'Nearby Els Encants flea market and Parc del Centre del Poblenou are free to explore.',
    sketchHint: 'Bullet-shaped glass tower lit with shimmering panels',
    freeOrCheap: true,
    entryCostLabel: 'Free plaza view',
  },
  {
    id: 'bunkers-carmel',
    name: 'Bunkers del Carmel',
    district: 'El Carmel',
    category: '360° Viewpoint',
    nearestStation: 'Alfons X / El Carmel',
    lines: ['L4', 'L5'],
    mapX: 430,
    mapY: 88,
    lat: 41.4193,
    lng: 2.1618,
    studentTip: 'Classic free sunset viewpoint over the entire city—bring a jacket and check closing hours (usually 19:30).',
    sketchHint: 'Hilltop stone ruins overlooking city grid and sea horizon',
    freeOrCheap: true,
    entryCostLabel: 'Free',
  },
  {
    id: 'tibidabo',
    name: 'Tibidabo',
    district: 'Collserola',
    category: 'Mountain & Church',
    nearestStation: 'Av. Tibidabo / Peu del Funicular',
    lines: ['FGC'],
    mapX: 168,
    mapY: 84,
    lat: 41.4225,
    lng: 2.1186,
    studentTip: 'Your T-Jove or T-Casual metro zone 1 card covers the FGC train to Peu del Funicular + Vallvidrera Funicular!',
    sketchHint: 'Mountain peak with Ferris wheel and church topped by statue',
    freeOrCheap: true,
    entryCostLabel: 'Free panoramic terrace',
  },
];

export interface RouteStep {
  instruction: string;
  transportType: 'walk' | 'metro' | 'bus' | 'fgc';
  lineCode?: string;
  lineColor?: string;
  stopsCount?: number;
  durationMinutes?: number;
}

export interface DirectionsResult {
  mode: TransportMode;
  estimatedMinutes: number;
  summary: string;
  steps: RouteStep[];
  uncertaintyNote: string | null;
  studentTip: string | null;
}

export interface RecognitionResponse {
  status: 'recognized' | 'uncertain' | 'non_landmark';
  landmarkName: string;
  landmarkCategory: string;
  confidenceNote: string;
  alternativeLandmark: string | null;
  playfulResponse: string | null;
  matchedLandmarkId: string | null;
  alternativeLandmarkId?: string | null;
  directions: DirectionsResult | null;
  isOfflineResult?: boolean;
}

export interface TripLeg {
  id: string;
  fromName: string;
  toName: string;
  landmarkId: string | null;
  directions: DirectionsResult;
  sketchDataUrl?: string;
  confirmedAt: string;
  challengeGuessedCorrectly?: boolean;
}

export const NEW_STUDENT_STARTER_ROUTE = [
  'placa-catalunya',
  'arc-de-triomf',
  'parc-ciutadella',
  'barceloneta',
  'macba',
  'bunkers-carmel',
];

function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((aLat * Math.PI) / 180) *
      Math.cos((bLat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export function findLandmarkByNameOrId(query: string): Landmark | undefined {
  const normalized = query.trim().toLowerCase();
  return BARCELONA_LANDMARKS.find(
    (l) =>
      l.id === normalized ||
      l.name.toLowerCase() === normalized ||
      l.name.toLowerCase().includes(normalized) ||
      normalized.includes(l.name.toLowerCase())
  );
}

/**
 * Offline transit solver using shared TMB metro / FGC lines and walking distance.
 * Ensures travelers with zero connectivity still get honest, accurate routes.
 */
export function computeOfflineDirections(
  fromQuery: string,
  toLandmark: Landmark,
  studentMode: boolean
): DirectionsResult {
  const fromLandmark = findLandmarkByNameOrId(fromQuery);

  if (fromLandmark && fromLandmark.id === toLandmark.id) {
    return {
      mode: 'walk',
      estimatedMinutes: 2,
      summary: `You are already at ${toLandmark.name}.`,
      steps: [
        {
          instruction: `Explore ${toLandmark.name} right around ${toLandmark.nearestStation}.`,
          transportType: 'walk',
          lineCode: 'Walk',
          lineColor: BARCELONA_LINES.WALK.color,
          durationMinutes: 2,
        },
      ],
      uncertaintyNote: null,
      studentTip: studentMode ? toLandmark.studentTip : null,
    };
  }

  if (fromLandmark) {
    const distKm = haversineKm(fromLandmark.lat, fromLandmark.lng, toLandmark.lat, toLandmark.lng);
    // Walking speed ~4.5 km/h with street detour factor 1.2
    const walkMinutes = Math.max(4, Math.round(((distKm * 1.2) / 4.5) * 60));

    if (walkMinutes <= 15) {
      return {
        mode: 'walk',
        estimatedMinutes: walkMinutes,
        summary: `A pleasant ${walkMinutes}-minute walk from ${fromLandmark.name} to ${toLandmark.name}.`,
        steps: [
          {
            instruction: `Walk ${walkMinutes} min (${(distKm * 1.2).toFixed(1)} km) from ${fromLandmark.name} toward ${toLandmark.district}.`,
            transportType: 'walk',
            lineCode: 'Walk',
            lineColor: BARCELONA_LINES.WALK.color,
            durationMinutes: walkMinutes,
          },
        ],
        uncertaintyNote: 'Computed from offline Barcelona street & transit map.',
        studentTip: studentMode ? toLandmark.studentTip : null,
      };
    }

    // Check direct shared line
    const sharedLines = fromLandmark.lines.filter((line) => toLandmark.lines.includes(line));
    if (sharedLines.length > 0) {
      const lineCode = sharedLines[0];
      const lineInfo = BARCELONA_LINES[lineCode] ?? BARCELONA_LINES.L3;
      const rideMinutes = Math.max(6, Math.round(distKm * 2.5 + 4));
      const walkEnd = toLandmark.id === 'park-guell' || toLandmark.id === 'bunkers-carmel' ? 12 : 5;
      const total = rideMinutes + walkEnd + 3;

      return {
        mode: lineInfo.type === 'fgc' ? 'fgc' : 'metro',
        estimatedMinutes: total,
        summary: `Take ${lineInfo.name} directly from ${fromLandmark.nearestStation} to ${toLandmark.nearestStation}.`,
        steps: [
          {
            instruction: `Walk to ${fromLandmark.nearestStation} station (about 3 min).`,
            transportType: 'walk',
            lineCode: 'Walk',
            lineColor: BARCELONA_LINES.WALK.color,
            durationMinutes: 3,
          },
          {
            instruction: `Ride ${lineInfo.code} toward ${toLandmark.nearestStation} and exit at ${toLandmark.nearestStation}.`,
            transportType: lineInfo.type === 'fgc' ? 'fgc' : 'metro',
            lineCode: lineInfo.code,
            lineColor: lineInfo.color,
            durationMinutes: rideMinutes,
          },
          {
            instruction: `Walk ${walkEnd} min from ${toLandmark.nearestStation} to ${toLandmark.name}.`,
            transportType: 'walk',
            lineCode: 'Walk',
            lineColor: BARCELONA_LINES.WALK.color,
            durationMinutes: walkEnd,
          },
        ],
        uncertaintyNote: 'Generated using the offline Barcelona transit network. Confirm exact platform direction in the TMB app.',
        studentTip: studentMode ? toLandmark.studentTip : null,
      };
    }

    // Transfer via Plaça de Catalunya / Passeig de Gràcia / Diagonal
    const firstLineCode = fromLandmark.lines[0] ?? 'L3';
    const secondLineCode = toLandmark.lines[0] ?? 'L4';
    const firstLine = BARCELONA_LINES[firstLineCode] ?? BARCELONA_LINES.L3;
    const secondLine = BARCELONA_LINES[secondLineCode] ?? BARCELONA_LINES.L4;
    const hub = firstLineCode === 'L5' || secondLineCode === 'L5' ? 'Diagonal / Passeig de Gràcia' : 'Plaça de Catalunya';
    const total = Math.max(16, Math.round(distKm * 3.2 + 12));

    return {
      mode: 'metro',
      estimatedMinutes: total,
      summary: `Take ${firstLine.code} from ${fromLandmark.nearestStation} to ${hub}, then transfer to ${secondLine.code} for ${toLandmark.nearestStation}.`,
      steps: [
        {
          instruction: `Walk to ${fromLandmark.nearestStation} station (3 min).`,
          transportType: 'walk',
          lineCode: 'Walk',
          lineColor: BARCELONA_LINES.WALK.color,
          durationMinutes: 3,
        },
        {
          instruction: `Take ${firstLine.code} to ${hub}.`,
          transportType: firstLine.type === 'fgc' ? 'fgc' : 'metro',
          lineCode: firstLine.code,
          lineColor: firstLine.color,
          durationMinutes: Math.round((total - 8) * 0.45),
        },
        {
          instruction: `Transfer to ${secondLine.code} and ride to ${toLandmark.nearestStation}.`,
          transportType: secondLine.type === 'fgc' ? 'fgc' : 'metro',
          lineCode: secondLine.code,
          lineColor: secondLine.color,
          durationMinutes: Math.round((total - 8) * 0.55),
        },
        {
          instruction: `Walk 5 min to ${toLandmark.name}.`,
          transportType: 'walk',
          lineCode: 'Walk',
          lineColor: BARCELONA_LINES.WALK.color,
          durationMinutes: 5,
        },
      ],
      uncertaintyNote: 'Generated using the offline Barcelona transit network. Confirm transfer timings on the TMB app or Google Maps.',
      studentTip: studentMode ? toLandmark.studentTip : null,
    };
  }

  // Fallback when origin is custom text and offline
  const primaryLine = BARCELONA_LINES[toLandmark.lines[0] ?? 'L3'] ?? BARCELONA_LINES.L3;
  return {
    mode: primaryLine.type === 'fgc' ? 'fgc' : 'metro',
    estimatedMinutes: 22,
    summary: `From ${fromQuery}, connect to ${primaryLine.name} toward ${toLandmark.nearestStation}.`,
    steps: [
      {
        instruction: `Head to the nearest Metro/FGC station from ${fromQuery} and connect onto ${primaryLine.code}.`,
        transportType: primaryLine.type === 'fgc' ? 'fgc' : 'metro',
        lineCode: primaryLine.code,
        lineColor: primaryLine.color,
        durationMinutes: 17,
      },
      {
        instruction: `Get off at ${toLandmark.nearestStation} and walk 5 min to ${toLandmark.name}.`,
        transportType: 'walk',
        lineCode: 'Walk',
        lineColor: BARCELONA_LINES.WALK.color,
        durationMinutes: 5,
      },
    ],
    uncertaintyNote: `Offline estimate from "${fromQuery}". Connect to data or check TMB/Google Maps for your exact starting street.`,
    studentTip: studentMode ? toLandmark.studentTip : null,
  };
}
