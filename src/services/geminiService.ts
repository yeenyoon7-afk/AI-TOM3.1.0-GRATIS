import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { DashboardData, ReviewData } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function analyzeSingleReview(text: string): Promise<ReviewData> {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Analyze the following single customer review.
    
Review:
"${text}"

Instructions:
1. Extract the review text.
2. Assign a sentiment score from -1.0 (very negative) to 1.0 (very positive).
3. Use today's date (${new Date().toISOString().split('T')[0]}) as the date.
`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          date: { type: Type.STRING, description: "YYYY-MM-DD" },
          sentimentScore: { type: Type.NUMBER, description: "-1.0 to 1.0" },
          text: { type: Type.STRING }
        },
        required: ["date", "sentimentScore", "text"]
      }
    }
  });

  const resText = response.text;
  if (!resText) throw new Error("No response from AI");
  return JSON.parse(resText) as ReviewData;
}

export async function analyzeReviews(rawText: string): Promise<DashboardData> {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Analyze the following raw customer reviews and extract a structured report.
    
Raw Reviews:
${rawText}

Instructions:
1. Extract individual reviews, estimating a date if not explicitly provided (use recent dates spread out over the last few months if needed to show a trend). Assign a sentiment score from -1.0 (very negative) to 1.0 (very positive).
2. Identify the most frequent words or short phrases used in complaints and praises. Provide a weight (value) for each.
3. Write an executive summary detailing the top 3 actionable areas for improvement.
4. List the top 3 actionable areas as short strings.
`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reviews: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                date: { type: Type.STRING, description: "YYYY-MM-DD" },
                sentimentScore: { type: Type.NUMBER, description: "-1.0 to 1.0" },
                text: { type: Type.STRING }
              },
              required: ["date", "sentimentScore", "text"]
            }
          },
          wordFrequencies: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                value: { type: Type.NUMBER, description: "Frequency or importance weight (e.g., 10 to 100)" },
                type: { type: Type.STRING, description: "'complaint' or 'praise'" }
              },
              required: ["text", "value", "type"]
            }
          },
          executiveSummary: { type: Type.STRING, description: "Markdown formatted executive summary" },
          actionableAreas: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["reviews", "wordFrequencies", "executiveSummary", "actionableAreas"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from AI");
  return JSON.parse(text) as DashboardData;
}

export async function generatePodcastScript(data: DashboardData): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `You are an expert podcast producer. Create a short, engaging 1-minute podcast script between two hosts, Joe and Jane, discussing the following customer feedback analysis. 
    
    Dashboard Data:
    ${JSON.stringify(data, null, 2)}
    
    Format the output EXACTLY like this, with no other text or markdown formatting:
    TTS the following conversation between Joe and Jane:
    Joe: [Dialogue]
    Jane: [Dialogue]
    Joe: [Dialogue]
    ...`
  });
  return response.text || "";
}

export async function generatePodcastAudio(script: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: script }] }],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        multiSpeakerVoiceConfig: {
          speakerVoiceConfigs: [
            {
              speaker: 'Joe',
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' }
              }
            },
            {
              speaker: 'Jane',
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Puck' }
              }
            }
          ]
        }
      }
    }
  });
  
  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("Failed to generate audio");
  return base64Audio;
}
