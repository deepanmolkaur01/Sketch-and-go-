import express from 'express';
import http from 'http';
import path from 'path';
import {fileURLToPath} from 'url';
import dotenv from 'dotenv';
import {GoogleGenAI, ThinkingLevel, Type} from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const KNOWN_LANDMARKS_LIST = [
  'placa-catalunya (Plaça de Catalunya)',
  'sagrada-familia (Sagrada Família)',
  'park-guell (Park Güell)',
  'casa-batllo (Casa Batlló)',
  'la-pedrera (Casa Milà / La Pedrera)',
  'arc-de-triomf (Arc de Triomf)',
  'parc-ciutadella (Parc de la Ciutadella)',
  'barceloneta (Barceloneta Beach)',
  'catedral-barcelona (Barcelona Cathedral)',
  'mercat-boqueria (Mercat de la Boqueria)',
  'macba (MACBA Museum)',
  'palau-musica (Palau de la Música Catalana)',
  'montjuic (Montjuïc & Magic Fountain)',
  'camp-nou (Spotify Camp Nou)',
  'hospital-sant-pau (Hospital de Sant Pau)',
  'torre-glories (Torre Glòries)',
  'bunkers-carmel (Bunkers del Carmel)',
  'tibidabo (Tibidabo)',
].join(', ');

const TMB_COLORS_GUIDE =
  'L1=#E2001A, L2=#9C3E96, L3=#35A847, L4=#F6B900, L5=#0074B8, L9S=#F37121, L10S=#00A5E2, L11=#A5CD39, FGC=#7CB518, Bus=#D9232E, Walk=#0F4C81';

const directionsSchema = {
  type: Type.OBJECT,
  properties: {
    mode: {
      type: Type.STRING,
      description: 'One of: walk, metro, bus, fgc, mixed',
    },
    estimatedMinutes: {
      type: Type.INTEGER,
      description: 'Total estimated travel time in minutes',
    },
    summary: {
      type: Type.STRING,
      description: 'Friendly 1-2 sentence route summary',
    },
    steps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          instruction: {type: Type.STRING},
          transportType: {
            type: Type.STRING,
            description: 'One of: walk, metro, bus, fgc',
          },
          lineCode: {
            type: Type.STRING,
            description: 'Short line badge e.g. L1, L2, L3, L4, L5, FGC, Bus, or Walk',
          },
          lineColor: {
            type: Type.STRING,
            description: 'Official hex color for the line',
          },
          stopsCount: {
            type: Type.INTEGER,
            description: 'Approximate number of stops if metro/fgc/bus',
          },
          durationMinutes: {
            type: Type.INTEGER,
          },
        },
        required: ['instruction', 'transportType'],
      },
    },
    uncertaintyNote: {
      type: Type.STRING,
      nullable: true,
      description: 'Explicit note if any bus/line detail is uncertain or needs TMB verification',
    },
    studentTip: {
      type: Type.STRING,
      nullable: true,
      description: 'Budget/student/newcomer tip if student or newcomer mode is enabled',
    },
  },
  required: ['mode', 'estimatedMinutes', 'summary', 'steps'],
};

const recognitionSchema = {
  type: Type.OBJECT,
  properties: {
    status: {
      type: Type.STRING,
      description: 'Must be one of: recognized, uncertain, non_landmark',
    },
    landmarkName: {
      type: Type.STRING,
      description: 'Identified Barcelona landmark name, or short label of non-landmark drawing',
    },
    landmarkCategory: {
      type: Type.STRING,
      description: 'Category e.g. Modernisme Basilica, Beachfront, Doodle, etc.',
    },
    confidenceNote: {
      type: Type.STRING,
      description: 'Brief 1-sentence note explaining what visual clues were recognized',
    },
    alternativeLandmark: {
      type: Type.STRING,
      nullable: true,
      description: 'Required when status is uncertain: one plausible alternative Barcelona landmark',
    },
    matchedLandmarkId: {
      type: Type.STRING,
      nullable: true,
      description: 'Matching landmark slug ID from the known list if it matches one, else null',
    },
    alternativeLandmarkId: {
      type: Type.STRING,
      nullable: true,
      description: 'Matching landmark slug ID for alternativeLandmark if applicable, else null',
    },
    playfulResponse: {
      type: Type.STRING,
      nullable: true,
      description: 'Warm, playful Barcelona-flavored response if status is non_landmark',
    },
    directions: {
      ...directionsSchema,
      nullable: true,
    },
  },
  required: ['status', 'landmarkName', 'landmarkCategory', 'confidenceNote'],
};

function stripDataUrl(input: string): string {
  const commaIdx = input.indexOf(',');
  if (commaIdx !== -1 && input.slice(0, commaIdx).includes('base64')) {
    return input.slice(commaIdx + 1);
  }
  return input;
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '12mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  app.post('/api/recognize', async (req, res) => {
    try {
      const {
        imageBase64,
        mimeType = 'image/png',
        currentLocation = 'Plaça de Catalunya',
        studentMode = false,
        newcomerMode = false,
        challengeTarget = '',
        challengeGuess = '',
      } = req.body ?? {};

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({error: 'Please draw or upload an image first.'});
        return;
      }

      const allowedMime = ['image/png', 'image/jpeg', 'image/webp'].includes(mimeType)
        ? mimeType
        : 'image/png';

      const cleanBase64 = stripDataUrl(imageBase64);
      const ai = getAiClient();

      const systemInstruction = `You are "Sketch & Go Barcelona", an upbeat, knowledgeable local Barcelona transit & landmark guide.
Your job:
1. Examine the user's hand-drawn digital sketch OR photo of a notebook drawing/landmark.
2. Decide if it depicts a Barcelona landmark (or famous Barcelona site/neighborhood):
   - Known landmark IDs: ${KNOWN_LANDMARKS_LIST}.
   - If the image is blank or almost empty, return status "non_landmark" with a gentle playful prompt to sketch something.
   - If the image clearly shows something that is NOT a landmark (e.g., a heart, smiley face, cat, dog, coffee cup, flower, stick figure, pizza), set status to "non_landmark", name what they drew in landmarkName, set directions to null, and write a charming, playful Barcelona-themed reply in playfulResponse (e.g., mentioning local spots in El Born, Barceloneta, or Gaudí playfully, and inviting them to draw a landmark).
   - If the drawing resembles a Barcelona landmark but is ambiguous or rough, set status to "uncertain", put your best guess in landmarkName (and matchedLandmarkId if in known list), provide ONE plausible alternative in alternativeLandmark (and alternativeLandmarkId), and provide directions for your best guess.
   - If reasonably clear, set status to "recognized" and provide directions.
3. Public Transport Directions Rules (from "${currentLocation}" to the recognized landmark):
   - If walking takes under 15 minutes, recommend walking (mode: "walk").
   - Otherwise use Barcelona public transport: TMB Metro (L1-L5, L9S, L10S, L11), FGC, or TMB Bus.
   - Use these official colors for lineColor: ${TMB_COLORS_GUIDE}.
   - CRITICAL ACCURACY RULE: Never invent bus route numbers or metro line numbers you are unsure about! If you are unsure of a specific bus number or exact transfer, omit the guessed number, state clearly in the step that riders should verify the exact bus/line on the TMB app or Google Maps, and populate uncertaintyNote.
   - Keep instructions concise, friendly, and practical for someone reading on a phone while walking.
4. Modes:
   - Student mode active: ${Boolean(studentMode)}. If true, ALWAYS include a helpful studentTip with free entry times, student discounts, T-Jove/T-Casual advice, or budget food/hangout tips near the destination.
   - Newcomer mode active: ${Boolean(newcomerMode)}. If true, add practical orientation advice in studentTip (like which metro exit to watch for, T-Jove/T-Casual card tips, or how Eixample blocks work).
   ${challengeTarget ? `- Challenge mode note: The drawer was trying to sketch "${challengeTarget}" and their friend guessed "${challengeGuess || 'nothing'}". Mention playfully in confidenceNote how recognizable the sketch was!` : ''}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: allowedMime,
                data: cleanBase64,
              },
            },
            {
              text: `Identify this drawing or photo and give Barcelona public transport directions starting from "${currentLocation}".`,
            },
          ],
        },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: recognitionSchema,
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({error: 'Empty response from AI vision service.'});
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to recognize sketch.';
      console.error('Error in /api/recognize:', error);
      res.status(500).json({error: message});
    }
  });

  app.post('/api/directions', async (req, res) => {
    try {
      const {
        fromLocation = 'Plaça de Catalunya',
        toLandmark = '',
        studentMode = false,
        newcomerMode = false,
      } = req.body ?? {};

      if (!toLandmark || typeof toLandmark !== 'string') {
        res.status(400).json({error: 'Destination landmark is required.'});
        return;
      }

      const ai = getAiClient();
      const systemInstruction = `You are a helpful Barcelona public transport navigator.
Give clear, realistic public transport directions in Barcelona from "${fromLocation}" to "${toLandmark}".
- Recommend walking if under 15 minutes.
- Otherwise use TMB Metro (L1-L5, L9S, L10S, L11), FGC, or TMB Bus with official colors: ${TMB_COLORS_GUIDE}.
- NEVER invent bus numbers or metro line numbers you are unsure about. If unsure of an exact bus number, say so and set uncertaintyNote.
- Student mode: ${Boolean(studentMode)}. Newcomer mode: ${Boolean(newcomerMode)}. If either is true, include practical budget/student/newcomer tips in studentTip.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Provide Barcelona public transport directions from "${fromLocation}" to "${toLandmark}".`,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: directionsSchema,
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({error: 'Empty response from AI directions service.'});
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch directions.';
      console.error('Error in /api/directions:', error);
      res.status(500).json({error: message});
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: {server: httpServer},
        hmr: disableHmr ? false : {server: httpServer},
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Sketch & Go Barcelona running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
