
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { AdDimension, AdRequest } from "../types";

const mapDimensionToAspectRatio = (dim: AdDimension): "1:1" | "4:3" | "3:4" | "9:16" | "16:9" => {
  switch (dim) {
    case AdDimension.SQUARE: return "1:1";
    case AdDimension.LANDSCAPE: return "16:9"; 
    case AdDimension.PORTRAIT: return "3:4";
    case AdDimension.STORY: return "9:16";
    default: return "1:1";
  }
};

export const generateAdImage = async (request: AdRequest): Promise<string | null> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `You are a professional advertising design engine. 
  
  CORE MISSION: Transform the source product image into a high-end advertisement for the ${request.country} market in ${request.dimension} format.
  
  CRITICAL CONSTRAINTS:
  1. SCENE PRESERVATION: DO NOT ALTER THE ORIGINAL PRODUCT OR BACKGROUND SCENE. The content of the provided image must remain untouched. 
  2. FRAME & STYLE: Surround or extend the scene with professional framing, borders, or layout adjustments that align with the style: "${request.stylePrompt}".
  3. LOCALIZED TYPOGRAPHY: 
     - TEXT TO INCLUDE: "${request.copy}"
     - PLACEMENT: Place the text strategically within the frame/layout where it is most impactful and legible.
     - DESIGN: The font choice, size, and layout must complement the "${request.stylePrompt}" theme and feel native to ${request.country}.
  
  FINAL GOAL: A production-ready localized ad that looks intentionally designed for social media.`;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: request.image.split(',')[1],
              mimeType: 'image/png',
            },
          },
          { text: prompt },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: mapDimensionToAspectRatio(request.dimension),
        },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Gemini Ad Generation Error:", error);
    throw error;
  }
};
