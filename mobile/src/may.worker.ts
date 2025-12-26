import { pipeline, TextGenerationPipeline } from "@xenova/transformers";

// Explicitly defining the structure of the output we expect from Transformers.js
interface GenerationOutput {
  generated_text: string;
}

let generator: TextGenerationPipeline | null = null;

const MAY_PERSONA = [
  "My name is 'May'.",
  "I am an AI companion designed to assist and engage in meaningful conversations.",
  "I was created by Kaushik Tambe, as a part of GENESIS project.",
  "Gensis is an open-source project focused on AI Integration."
].join(" ") + " <|endoftext|> ";

self.onmessage = async (e: MessageEvent) => {
  const { type, text } = e.data;

  if (type === "load") {
    try {
      generator = await pipeline("text-generation", "Xenova/gpt2", {
        progress_callback: (p: { progress: number }) => 
          self.postMessage({ type: "progress", data: p }),
      });
      self.postMessage({ type: "ready" });
    } catch (error: any) {
      self.postMessage({ type: "error", error: error.message || "Failed to load model" });
    }
    return;
  }

  if (type === "chat" && generator) {
    const prompt = `${MAY_PERSONA}\nUser: ${text}\nMay:`;
    
    // Using 'any' here briefly to bypass the strict TextGenerationOutput check
    const output = await generator(prompt, {
      max_new_tokens: 60,
      temperature: 0.7,
      repetition_penalty: 1.2,
      do_sample: true,
      top_k: 40,
    }) as unknown as GenerationOutput[];

    const response = output[0].generated_text.replace(prompt, "").trim();
    self.postMessage({ type: "response", text: response });
  }
};