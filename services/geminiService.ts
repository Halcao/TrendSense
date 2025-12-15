import { GoogleGenAI, Type } from "@google/genai";
import { RSSItem, ProcessedItem, FilterStandard, FeedbackItem } from '../types';

/**
 * Filter and categorize RSS items.
 * Now returns ALL items, marked with `isRelevant` boolean.
 */
export const processFeedWithGemini = async (
  items: RSSItem[],
  standards: FilterStandard[],
  apiKey: string,
  model: string
): Promise<ProcessedItem[]> => {
  if (items.length === 0) return [];
  if (!apiKey) {
    console.error("API Key missing");
    return [];
  }
  
  const itemsToProcess = items.slice(0, 30); // Limit for demo
  const activeStandards = standards.filter(s => s.active).map(s => s.text).join("; ");

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `
    You are a personal news editor. 
    1. Analyze the provided list of RSS news items.
    2. Compare them against these user standards: "${activeStandards || "General interest"}".
    3. For EACH item, decide if it is 'relevant' (should be shown) or 'irrelevant' (filtered out).
    4. For ALL items (even irrelevant ones):
       - Assign a 'category'.
       - Create a 'tag' (2-4 Simplified Chinese characters).
       - Assign a 'relevanceScore' (0-100).
       - Provide a short 'reason' in Simplified Chinese.
    
    Input Items:
    ${JSON.stringify(itemsToProcess.map(i => ({ id: i.id, title: i.title, snippet: i.contentSnippet })))}
  `;

  try {
    const response = await ai.models.generateContent({
      model: model || "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              isRelevant: { type: Type.BOOLEAN, description: "True if matches standards, False if it should be hidden" },
              category: { type: Type.STRING },
              tag: { type: Type.STRING, description: "2-4 Chinese characters summary" },
              relevanceScore: { type: Type.NUMBER },
              reason: { type: Type.STRING }
            },
            required: ["id", "isRelevant", "category", "tag", "relevanceScore"]
          }
        }
      }
    });

    const data = JSON.parse(response.text || "[]");
    
    // Merge back with original item data
    const results: ProcessedItem[] = [];
    for (const res of data) {
      const original = itemsToProcess.find(i => i.id === res.id);
      if (original) {
        results.push({
          ...original,
          isRelevant: res.isRelevant,
          category: res.category,
          tag: res.tag,
          relevanceScore: res.relevanceScore,
          reason: res.reason
        });
      }
    }

    return results;

  } catch (error) {
    console.error("Gemini processing error:", error);
    return [];
  }
};

/**
 * Discovery feature
 */
export const searchFeedsWithGemini = async (topic: string, apiKey: string): Promise<{ title: string, url: string }[]> => {
  if (!apiKey) return [];

  const ai = new GoogleGenAI({ apiKey });
  
  try {
    // Search typically works best with Flash or Pro. Using a flash model for speed unless specified otherwise in future.
    // We can default to gemini-2.5-flash for search tools as it's efficient.
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Find 3-5 high quality, active RSS feed URLs for the topic: "${topic}". Return ONLY a raw JSON array of objects with "title" and "url" properties.`,
      config: {
        tools: [{ googleSearch: {} }],
      }
    });
    
    let text = response.text || "";
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    const feeds = JSON.parse(text);
    return Array.isArray(feeds) ? feeds : [];
  } catch (e) {
    console.error("Feed discovery error:", e);
    return [];
  }
};

/**
 * Analyzes user feedback to suggest new filter standards
 */
export const analyzeFeedback = async (
  feedback: FeedbackItem[],
  currentStandards: FilterStandard[],
  apiKey: string,
  model: string
): Promise<string[]> => {
  // Threshold: Don't analyze unless we have at least 5 interactions to avoid noise
  if (feedback.length < 5 || !apiKey) {
    console.log("Not enough feedback for analysis yet or missing API key.");
    return [];
  }

  const ai = new GoogleGenAI({ apiKey });

  // Group feedback
  const likes = feedback.filter(f => f.type === 'like' || f.type === 'recover_hidden');
  const dislikes = feedback.filter(f => f.type === 'dislike');
  const clicks = feedback.filter(f => f.type === 'click');

  const prompt = `
    Analyze the user's news reading feedback to refine their filter standards.
    
    Current Standards:
    ${currentStandards.map(s => `- ${s.text}`).join('\n')}

    User Interactions (Total ${feedback.length}):
    - LIKED/RECOVERED (${likes.length}):
      ${likes.slice(0, 20).map(f => `[${f.itemCategory}] ${f.itemTitle}`).join('\n')}
    
    - DISLIKED (${dislikes.length}):
      ${dislikes.slice(0, 20).map(f => `[${f.itemCategory}] ${f.itemTitle}`).join('\n')}

    - CLICKED (${clicks.length}):
      ${clicks.slice(0, 20).map(f => `[${f.itemCategory}] ${f.itemTitle}`).join('\n')}

    Task:
    Determine if there are ANY strong, clear patterns in the user's preferences that are missing from Current Standards.
    
    Rules:
    1. Only suggest a new standard if the pattern is obvious from the data (e.g., consistently disliking 'Sports' or consistently liking 'Quantum Computing').
    2. If the data is mixed, sparse, or ambiguous, return an empty array []. DO NOT guess.
    3. If suggestions are made, provide 1-2 concise, specific filter standards (in English).
    
    Return ONLY a JSON array of strings (the new standards).
  `;

  try {
    const response = await ai.models.generateContent({
      model: model || "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (e) {
    console.error("Feedback analysis error:", e);
    return [];
  }
};