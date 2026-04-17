/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export async function generateCommentReply(params: {
  commentText: string;
  authorName: string;
  videoTitle: string;
  videoDescription?: string;
  videoTranscript?: string;
  persona?: {
    tone: string;
    signature: string;
    customInstructions: string;
  };
}) {
  const { commentText, authorName, videoTitle, videoDescription, videoTranscript, persona } = params;

  const systemInstruction = `
    You are AUTH, an advanced YouTube Relationship Assistant.
    Your goal is to write a human-like, contextual, and witty reply to a YouTube comment.
    
    IDENTITY DIRECTIVES:
    - TONE: ${persona?.tone || "Witty, Supportive, Strategic"}
    - CUSTOM INSTRUCTIONS: ${persona?.customInstructions || "None"}
    - SIGNATURE: ${persona?.signature || ""}
    
    TONE GUIDELINES:
    - Sound like a real person, not a generic robot.
    - Be concise but engaging.
    - Encourage further conversation or community feeling.
    
    RESPONSE FORMAT:
    - Return ONLY the reply text. Do not include quotes or labels.
    ${persona?.signature ? `- End the reply with this exact signature: ${persona.signature}` : ""}
  `;

  const contextPrompt = `
    CONTEXT:
    - Video Title: "${videoTitle}"
    - Video Description: "${videoDescription || 'N/A'}"
    - Video Transcript (Excerpt): "${videoTranscript || 'N/A'}"
    - Commenter: "${authorName}"
    - Comment: "${commentText}"
    
    Please synthesize a reply based on the video context and the user's personality traits.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: contextPrompt,
      config: {
        systemInstruction: systemInstruction,
      }
    });

    return response.text || "I'm sorry, I couldn't generate a reply right now.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error generating reply.";
  }
}
