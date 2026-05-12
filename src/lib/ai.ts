import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize the Gemini API client
const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY || "dummy_api_key_for_build";
const genAI = new GoogleGenerativeAI(apiKey);

export async function analyzeResume(resumeText: string) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    const prompt = `Act as an expert technical recruiter. Analyze the following resume text and provide:
    1. Key strengths
    2. Areas for improvement
    3. Recommended skills to learn next for a software engineering career
    
    Resume Text:
    ${resumeText}`;
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error("Error analyzing resume with AI:", error);
    return "Error analyzing resume. Please try again later.";
  }
}

export async function chatWithAssistant(message: string, context: string = "") {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    const prompt = `You are a helpful AI career assistant for a platform called SkillBridge AI. 
    Context about the user: ${context}
    User Message: ${message}`;
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error("Error chatting with AI:", error);
    return "I'm having trouble connecting right now. Please try again later.";
  }
}
