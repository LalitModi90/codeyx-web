import fs from 'fs';

interface GeminiOptions {
  responseMimeType?: string;
  writeErrorLog?: boolean;
}

/**
 * Sends a prompt to the Google Gemini API.
 * Consolidates duplicate HTTP requests, error handling, and response extracting.
 * 
 * @param prompt System instructions + user query combined
 * @param options Configuration options (responseMimeType, writeErrorLog)
 * @returns Clean, trimmed text response from the Gemini model
 */
export const callGemini = async (prompt: string, options: GeminiOptions = {}): Promise<string> => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API Key is not configured');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
  
  const body: any = {
    contents: [{ parts: [{ text: prompt }] }],
  };

  if (options.responseMimeType) {
    body.generationConfig = { responseMimeType: options.responseMimeType };
  }

  const response = await globalThis.fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    if (options.writeErrorLog) {
      try {
        fs.writeFileSync('debug_gemini_error.txt', `STATUS: ${response.status}\nERROR: ${errText}`);
      } catch (logErr) {
        console.error('Failed to write Gemini debug error file:', logErr);
      }
    }
    throw new Error(`Gemini API error: ${response.status} - ${errText}`);
  }

  const result = await response.json();
  const aiText = result.candidates?.[0]?.content?.parts?.[0]?.text;
  
  if (aiText === undefined || aiText === null) {
    throw new Error('Empty response from Gemini API');
  }

  return aiText.trim();
};
