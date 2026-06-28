import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Modality, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { MACHINERY_MANUALS, MachineManual } from "./src/data/manuals";

dotenv.config();

const app = express();
const PORT = 3000;

// Enable large JSON payloads for base64 audio/video/image uploads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Initialize Google Gen AI
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn("WARNING: GEMINI_API_KEY environment variable is missing.");
}

const ai = new GoogleGenAI({
  apiKey: apiKey || "MOCK_KEY",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Helper to find a manual
function getManual(machineId: string): MachineManual | undefined {
  return MACHINERY_MANUALS.find((m) => m.id === machineId);
}

// Endpoint: Health Check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Endpoint: Get Manuals List
app.get("/api/manuals", (req, res) => {
  res.json(MACHINERY_MANUALS);
});

// Endpoint: Initiate Troubleshooting (Recright + Zefort flow)
app.post("/api/troubleshoot/initiate", async (req, res) => {
  try {
    const { machineId, description, errorCode, media } = req.body;

    const manual = getManual(machineId);
    if (!manual) {
      return res.status(404).json({ error: "Technical manual not found for this machinery." });
    }

    // Build the grounding context from the manual
    const manualContext = `
DOKUMENTID: ${manual.modelCode}
MASKIN/OBJEKT: ${manual.name} (${manual.type})
BESKRIVNING: ${manual.description}

SÄKERHETSINSTRUKTIONER (STRIKT):
${manual.safetyInstructions.map((s) => `- ${s}`).join("\n")}

REKOMMENDERADE VERKTYG:
${manual.recommendedTools.map((t) => `- ${t}`).join("\n")}

MANUALAVSNITT:
${manual.sections.map((sec) => `## ${sec.title}\n${sec.content}`).join("\n\n")}

OFFICIELLA FELKODER:
${manual.errorCodes
  .map(
    (err) => `Felkod: ${err.code}
Beskrivning: ${err.description}
Åtgärdssteg:
${err.steps.map((st, i) => `${i + 1}. ${st}`).join("\n")}`
  )
  .join("\n\n")}
`;

    // System instruction for MechRight AI
    const systemInstruction = `
Du är MechRight AI - en sluten, säker och strikt auktoritativ expertmekaniker ansluten till ett säkert manualsystem (Zefort-modellen).
Du har EXKLUSIV och SÄKER tillgång till den officiella tekniska manualen för ${manual.name}.

Dina regler:
1. Basera dina svar ENBART på den bifogade manualen. Hitta ALDRIG på specifikationer, tryck, resistanser, temperaturer, vridmoment eller procedurer som inte uttryckligen nämns.
2. Om mekanikern anger en felkod, leta genast upp den i listan över officiella felkoder och prioritera de officiella stegen i manualen.
3. Om mekanikern bifogar media (bild, ljud eller video), analysera det noga. Lyssna efter missljud om ljud bifogas, eller titta efter läckor, skador, mätarställningar eller komponenter om bild/video bifogas. Relatera det du ser till manualen.
4. Svara ALLTID på svenska. Var pedagogisk, extremt säkerhetsmedveten, kortfattad och handlingskraftig.
5. Inled ditt svar med en tydlig säkerhetsvarning ifall arbetet involverar farliga spänningar, högt tryck eller rörliga delar.
6. Strukturera ditt svar i tre delar:
   - SÄKERHET OCH VERKTYG (Vilka skyddskläder, verktyg och säkringssteg behövs)
   - ANALYS OCH STARTPUNKT (Vad visar mediat/beskrivningen och vad säger manualen om detta)
   - FELSÖKNINGSSTEG (Steg-för-steg instruktioner för att påbörja felsökningen)
`;

    const contents: any[] = [];
    
    // Create prompt message
    let userPrompt = `Mekanikerns beskrivning av problemet: "${description || "Ingen skriftlig beskrivning angiven."}"\n`;
    if (errorCode) {
      userPrompt += `Mekanikern har angett följande felkod: ${errorCode}\n`;
    }
    userPrompt += `\nVänligen analysera symptomen och ge mig instruktioner för hur felsökningen ska påbörjas utifrån den officiella manualen.`;

    const parts: any[] = [{ text: userPrompt }];

    // If media is uploaded (image, audio, video)
    if (media && media.data && media.mimeType) {
      parts.push({
        inlineData: {
          data: media.data, // base64 string
          mimeType: media.mimeType,
        },
      });
      console.log(`Received media file of type: ${media.mimeType}, size: ${media.data.length} bytes`);
    }

    contents.push({ role: "user", parts });

    // Call Gemini 3.5 Flash (the recommended model for basic/multimodal Q&A)
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: `${systemInstruction}\n\nTeknisk manual för maskinen:\n${manualContext}`,
        temperature: 0.2, // Low temperature for high manual adherence (Zefort concept)
      },
    });

    const aiText = response.text || "Kunde inte generera ett svar. Kontrollera din inmatning och försök igen.";

    // Initialize the chat history for continuation
    const initialHistory = [
      { role: "user", parts: [{ text: userPrompt }] },
      { role: "model", parts: [{ text: aiText }] },
    ];

    res.json({
      initialGuidance: aiText,
      chatHistory: initialHistory,
      safetyInstructions: manual.safetyInstructions,
      recommendedTools: manual.recommendedTools,
    });
  } catch (error: any) {
    console.error("Error in /api/troubleshoot/initiate:", error);
    res.status(500).json({ error: error.message || "An error occurred during initiation." });
  }
});

// Endpoint: Chat/Dialogue Continues
app.post("/api/troubleshoot/chat", async (req, res) => {
  try {
    const { machineId, message, history, media } = req.body;

    const manual = getManual(machineId);
    if (!manual) {
      return res.status(404).json({ error: "Technical manual not found." });
    }

    const manualContext = `
DOKUMENTID: ${manual.modelCode}
MASKIN/OBJEKT: ${manual.name}
MANUALAVSNITT & SPECIFIKATIONER:
${manual.sections.map((sec) => `## ${sec.title}\n${sec.content}`).join("\n\n")}
${manual.errorCodes
  .map(
    (err) => `Felkod: ${err.code} - ${err.description}
Åtgärder: ${err.steps.join(", ")}`
  )
  .join("\n")}
`;

    const systemInstruction = `
Du är MechRight AI - mekanikerns interaktiva röst- och bildguide under pågående felsökning.
Du har strikt och säker tillgång till manualen för ${manual.name}.

Dina regler:
1. Fortsätt konversationen på svenska. Svara kortfattat eftersom mekanikern kan läsa detta på en skärm under en maskin eller lyssna via röstuppspelning.
2. Håll dig ENBART till fakta i manualen. Om mekanikern frågar om värden, referera till manualens specifikationer.
3. Om mekanikern skickar en ny bild (t.ex. multimeteravläsning, skadat kugghjul), analysera bilden och förklara vad manualen föreskriver för det skicket.
4. Uppmuntra säkerhet i varje steg (t.ex. att stänga av strömmen, använda handskar, avlasta tryck).
`;

    // Map incoming history to standard Gemini parts format
    // Ensure we filter out any invalid message roles or formats
    const formattedContents = history.map((h: any) => {
      return {
        role: h.role,
        parts: h.parts.map((p: any) => {
          if (p.text) return { text: p.text };
          if (p.inlineData) return { inlineData: p.inlineData };
          return p;
        }),
      };
    });

    // Append current message
    const currentParts: any[] = [{ text: message }];
    if (media && media.data && media.mimeType) {
      currentParts.push({
        inlineData: {
          data: media.data,
          mimeType: media.mimeType,
        },
      });
    }

    formattedContents.push({ role: "user", parts: currentParts });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: formattedContents,
      config: {
        systemInstruction: `${systemInstruction}\n\nTeknisk manual för maskinen:\n${manualContext}`,
        temperature: 0.3,
      },
    });

    const aiText = response.text || "Inget svar genererat.";

    res.json({
      text: aiText,
      updatedHistory: [
        ...formattedContents,
        { role: "model", parts: [{ text: aiText }] },
      ],
    });
  } catch (error: any) {
    console.error("Error in /api/troubleshoot/chat:", error);
    res.status(500).json({ error: error.message || "An error occurred during chat dialogue." });
  }
});

// Endpoint: Text to Speech (TTS) using gemini-3.1-flash-tts-preview
app.post("/api/tts", async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: "Text is required for TTS." });
    }

    // Clean up markdown formatting from the text so the speaker reads it more naturally
    const cleanText = text
      .replace(/[\*\#\`\_]/g, "") // Remove bold, italics, headers
      .replace(/-\s+/g, "") // Remove bullet list dashes
      .trim();

    console.log(`Generating TTS for: "${cleanText.substring(0, 60)}..."`);

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: `Läs upp detta på svenska med lugn och tydlig röst: ${cleanText}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Kore" }, // Warm Swedish-like speaker
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      throw new Error("No audio content returned from Gemini TTS model.");
    }

    res.json({ audio: base64Audio });
  } catch (error: any) {
    console.error("Error in /api/tts:", error);
    res.status(500).json({ error: error.message || "An error occurred during speech generation." });
  }
});

// Setup Vite Dev Server / Static Hosting
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MechRight Full-Stack Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
