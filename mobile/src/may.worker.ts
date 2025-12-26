import { env, pipeline, TextGenerationPipeline } from "@xenova/transformers";

// Optimized for Browser/Mobile memory management
env.allowLocalModels = false;
env.useBrowserCache = true;

interface GenerationOutput {
  generated_text: string;
}

let generator: TextGenerationPipeline | null = null;

// Cleaned Persona - formatted for GPT-2 tokenization
const MAY_PERSONA =
  "My name is 'May'. I am an AI companion created by Kaushik Tambe for the GENESIS project. I am helpful and engaging.";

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
      self.postMessage({ type: "error", error: error.message });
    }
    return;
  }

  if (type === "chat" && generator) {
    // Structure: <Persona> User: <Input> May:
    const prompt = `${MAY_PERSONA}\nUser: ${text}\nMay:`;

    const output = (await generator(prompt, {
      max_new_tokens: 45, // Shorter tokens reduce "garbage" loops
      temperature: 0.4, // Lower = more focused/less hallucination
      repetition_penalty: 1.4, // Stronger penalty to stop the RoosterTeeth-style loops
      do_sample: true,
      top_k: 20,
    })) as unknown as GenerationOutput[];

    let response = output[0].generated_text;

    // --- The Slicer: Removes everything except May's new words ---
    if (response.includes("May:")) {
      // Split at the LAST occurrence of "May:" to find the actual response
      const parts = response.split("May:");
      response = parts[parts.length - 1];
    }

    // --- The Safety Filter: Clean up trailing hallucinations ---
    response = response
      .split("User:")[0] // Stop if it tries to speak for you
      .split("\n")[0] // Stop at new lines to keep responses concise
      .split("<|endoftext|>")[0]
      .trim();

    if (!response || response.length < 2) {
      response = "I'm processing that. Could you tell me more?";
    }

    self.postMessage({ type: "response", text: response });
  }
};
