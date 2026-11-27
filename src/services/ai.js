import Groq from "groq-sdk";
import { MOCK_SUMMARY } from "./mockData";

export async function generateSummary(formData) {
  // HIDDEN FEATURE: Mock mode
  if (formData.apiKey?.toLowerCase() === 'mock') {
    console.log("Using Mock Data by request");
    await new Promise(resolve => setTimeout(resolve, 1500));
    return MOCK_SUMMARY;
  }

  let apiKey = formData.apiKey || import.meta.env.VITE_GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("Groq API Key is missing. Please enter it in the form or set VITE_GROQ_API_KEY in .env");
  }

  apiKey = apiKey.trim().replace(/^["']|["']$/g, '');
  const groq = new Groq({ apiKey, dangerouslyAllowBrowser: true });

  // Separate attachments
  const attachments = formData.attachments || [];
  const textAttachments = attachments.filter(f => f.type === 'text');
  const imageAttachments = attachments.filter(f => f.type === 'image');

  // Build enhanced prompt
  let extractedTextContext = "";
  if (textAttachments.length > 0) {
    extractedTextContext = "\n\nEXTRACTED TEXT FROM UPLOADED PDF FILES:\n" +
      textAttachments.map(t => `-- FILE: ${t.name} --\n${t.content}`).join("\n\n");
  }

  const basePrompt = `
    You are an expert medical AI assistant.
    Analyze the following patient data AND the attached extracted text/images (if any) to generate a comprehensive, professional Medical Episode Summary.
    
    Patient Name: ${formData.patientName}
    Age: ${formData.age}
    Gender: ${formData.gender}
    
    Symptoms/History:
    ${formData.symptoms}
    
    Medications Prescribed:
    ${formData.medications}
    
    Lab Results:
    ${formData.labResults}
    
    History/Notes:
    ${formData.history}

    ${extractedTextContext}

    OUTPUT FORMAT:
    Return valid JSON matching this structure exactly (do not wrap in markdown code blocks if possible, just raw JSON, or clean it up):
    {
      "title": "Medical Episode Summary",
      "patient": {
        "name": "${formData.patientName}",
        "age": "${formData.age}",
        "gender": "${formData.gender}"
      },
      "oneLineSummary": "A concise, professional one-sentence summary of the case for future doctors.",
      "sections": [
        {
          "title": "Presenting Illness & History",
          "content": "<p>Narrative description of the presenting illness...</p>"
        },
        {
          "title": "Treatment Analysis",
          "items": [
            {
              "name": "Medication Name",
              "status": "Appropriate / Excellent / etc",
              "details": [
                 { "label": "Dose", "value": "..." },
                 { "label": "Role", "value": "..." }
              ],
              "rationale": "Why this was prescribed..."
            }
          ]
        },
         {
          "title": "Lab Interpretation",
          "items": [
             {
               "name": "Test Name",
               "status": "High / Normal / Low",
               "details": [ { "label": "Result", "value": "..." } ],
               "rationale": "Clinical interpretation of this result..."
             }
          ]
        }
      ],
      "redFlags": [
        "Symptom 1 to watch for...",
        "Symptom 2..."
      ]
    }
    
    GUIDELINES:
    - Use "Presenting Illness", "Treatment Analysis", "Lab Interpretation" (if labs exist), and "Follow-up Recommendations" as section titles where appropriate.
    - "content" field is for general narrative text (can use HTML tags like <p>, <b>, <ul>).
    - "items" field is for structured data like medicines or labs. If a section is purely narrative, "items" can be null or empty.
    - Be extremely professional, reassuring, and precise.
    - Highlight abnormalities clearly in the Lab Interpretation.
    - If info is missing (e.g. labs), verify if it exists in the extracted text from files.
    - RETURN ONLY JSON.
  `;

  // Determine model strategy
  let modelsToTry = [];
  let messages = [];

  if (imageAttachments.length > 0) {
    // If we have images, we MUST use a vision model
    console.log("Image attachments detected. Using Vision Model.");
    modelsToTry = [
      "llama-3.2-90b-vision-preview",
      "llama-3.2-11b-vision-preview"
    ];

    // Construct content array for vision model
    const contentParts = [{ type: "text", text: basePrompt }];

    imageAttachments.forEach(img => {
      // img.content is "data:image/png;base64,..."
      // Groq Vision models support data URLs as { type: "image_url", image_url: { url: "..." } }
      contentParts.push({
        type: "image_url",
        image_url: {
          url: img.content
        }
      });
    });

    messages = [{ role: "user", content: contentParts }];

  } else {
    // Text only strategy
    modelsToTry = [
      "llama-3.3-70b-versatile",
      "llama-3.1-70b-versatile",
      "mixtral-8x7b-32768"
    ];
    messages = [{ role: "user", content: basePrompt }];
  }

  let lastError = null;

  for (const modelName of modelsToTry) {
    try {
      console.log(`Attempting to generate with Groq model: ${modelName}`);

      const completion = await groq.chat.completions.create({
        messages: messages,
        model: modelName,
        temperature: 0.2,
      });

      const text = completion.choices[0]?.message?.content || "";
      console.log(`Success with ${modelName}`);
      console.log("Raw Groq Response:", text);

      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("AI response did not contain valid JSON");
      }

      return JSON.parse(jsonMatch[0]);
    } catch (error) {
      console.warn(`Failed with Groq model ${modelName}:`, error.message);
      lastError = error;

      // If model not found or decommissioned (400/404), try next.
      if (error.status === 404 || error.status === 400 || error.message.includes('not found') || error.message.includes('decommissioned')) {
        continue;
      }
      // For auth errors (401), stop immediately
      if (error.status === 401) break;
    }
  }

  throw new Error(`All Groq model attempts failed. Last error: ${lastError?.message || "Unknown"}`);
}
