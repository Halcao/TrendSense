
import { GoogleGenAI, Type } from "@google/genai";
import { RSSItem, ProcessedItem, FilterStandard, FeedbackItem } from '../types';

const getAIClient = (apiKey?: string) => {
  const key = apiKey || process.env.API_KEY;
  return new GoogleGenAI({ apiKey: key });
};

export const CATEGORIES = [
  'Tech Trends',
  'Business Insights',
  'Science & Future',
  'Social Pulse',
  'Lifestyle & Culture',
  'Others'
];

export const processFeedWithGemini = async (
  items: RSSItem[],
  standards: FilterStandard[],
  model: string,
  apiKey?: string
): Promise<ProcessedItem[]> => {
  if (items.length === 0) return [];
  
  const ai = getAIClient(apiKey);
  const itemsToProcess = items.slice(0, 30);
  const activeStandards = standards.filter(s => s.active).map(s => s.text).join("; ");

  const prompt = `
    You are an expert news editor.
    
    Task:
    1. Analyze the provided RSS items.
    2. Filter content based on these user standards: "${activeStandards || "General high-quality news"}".
    3. Categorize every item into EXACTLY one of these 6 categories:
       - Tech Trends
       - Business Insights
       - Science & Future
       - Social Pulse
       - Lifestyle & Culture
       - Others
    
    Return a JSON array where each object contains:
    - id: (string)
    - category: (string, one of the 6 listed above)
    - tag: (string, 1-2 words summarizing the specific topic)
    - isRelevant: (boolean, true if it matches the user's standards)
    - relevanceScore: (number, 0-100)
    - reason: (string, a concise 1-sentence explanation of why it was chosen/filtered in English)
    
    Input:
    ${JSON.stringify(itemsToProcess.map(i => ({ id: i.id, title: i.title, snippet: i.contentSnippet })))}
  `;

  try {
    const response = await ai.models.generateContent({
      model: model || "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              isRelevant: { type: Type.BOOLEAN },
              category: { type: Type.STRING },
              tag: { type: Type.STRING },
              relevanceScore: { type: Type.NUMBER },
              reason: { type: Type.STRING }
            },
            required: ["id", "isRelevant", "category", "tag", "relevanceScore", "reason"]
          }
        }
      }
    });

    const data = JSON.parse(response.text || "[]");
    
    return data.map((res: any) => {
      const original = itemsToProcess.find(i => i.id === res.id);
      return original ? { ...original, ...res } : null;
    }).filter(Boolean);

  } catch (error) {
    console.error("Gemini processing error:", error);
    return [];
  }
};

export const searchFeedsWithGemini = async (topic: string, apiKey?: string): Promise<{ title: string, url: string }[]> => {
  const ai = getAIClient(apiKey);
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Find 3-5 high quality, active RSS feed URLs for the topic: "${topic}". Return ONLY a raw JSON array of objects with "title" and "url" properties.`,
      config: { tools: [{ googleSearch: {} }] }
    });
    
    let text = response.text || "";
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(text);
  } catch (e) {
    return [];
  }
};

export const analyzeFeedback = async (
  feedback: FeedbackItem[],
  currentStandards: FilterStandard[],
  model: string,
  apiKey?: string
): Promise<string[]> => {
  const ai = getAIClient(apiKey);
  const prompt = `Analyze user feedback history and suggest 1-2 new filtering standards (concise strings). Return as a JSON array of strings.`;
  try {
    const response = await ai.models.generateContent({
      model: model || "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: { type: Type.ARRAY, items: { type: Type.STRING } }
      }
    });
    return JSON.parse(response.text || "[]");
  } catch (e) {
    return [];
  }
};
