// The guide shown under an AI error: Ollama not usable -> free Gemini key; Gemini not available -> local model in Ollama.
import { geminiQuickSetup } from './gemini-setup.js';
import { ollamaQuickSetup } from './ollama-quick.js';

/** The guide that fits this error, or null. onReady() runs once the other engine is on (e.g. write the notes again). */
export const quickSetup = (error, onReady) => geminiQuickSetup(error, onReady) || ollamaQuickSetup(error, onReady);
