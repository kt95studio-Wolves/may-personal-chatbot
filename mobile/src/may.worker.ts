import { env, pipeline, TextGenerationPipeline } from "@xenova/transformers";

// Optimized for browser/Capacitor memory management
env.allowLocalModels = false;
env.useBrowserCache = true;

interface GenerationOutput {
  generated_text: string;
}

let generator: TextGenerationPipeline | null = null;

// Cleaned Persona - formatted for GPT-2 tokenization
const MAY_PERSONA =
  "My name is May. I am an AI companion created by Kaushik Tambe for the GENESIS project. I am helpful and engaging.";

// --- MATH INTERCEPTOR ---
// GPT-2 cannot do math. We solve it with JS for 0ms latency.
const solveMath = (text: string): string | null => {
  const mathRegex = /([0-9]+)\s*([\+\-\*\/])\s*([0-9]+)/;
  const match = text.match(mathRegex);
  if (match) {
    const [_, n1, op, n2] = match;
    // Use Number() for safer evaluation than pure eval
    const num1 = Number(n1);
    const num2 = Number(n2);
    let result;
    switch (op) {
      case "+":
        result = num1 + num2;
        break;
      case "-":
        result = num1 - num2;
        break;
      case "*":
        result = num1 * num2;
        break;
      case "/":
        result = num1 / num2;
        break;
      default:
        return null;
    }
    return `That's easy! ${n1} ${op} ${n2} equals ${result}.`;
  }
  return null;
};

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
    // 1. Check for Math first to prevent math-related hallucinations
    const mathResult = solveMath(text);
    if (mathResult) {
      self.postMessage({ type: "response", text: mathResult });
      return;
    }

    // 2. Strict Prompt Template to avoid leaking persona
    const prompt = `${MAY_PERSONA}\nUser: ${text}\nMay:`;

    const output = (await generator(prompt, {
      max_new_tokens: 40, // Keeping it short prevents "garbage" spewing
      temperature: 0.3, // Lower temperature = more focused, less hallucination
      repetition_penalty: 1.5, // Aggressive penalty stops the training-data loops
      do_sample: true,
      top_k: 20, // Limits pool to only highly probable tokens
    })) as unknown as GenerationOutput[];

    let response = output[0].generated_text;

    // 3. The Slicer (Removes the leaked context and prompt)
    if (response.includes("May:")) {
      const parts = response.split("May:");
      response = parts[parts.length - 1]; // Take only the final generated part
    }

    // 4. Final Safety Filter (Prevents the bot from talking as "User")
    response = response
      .split("User:")[0]
      .split("\n")[0] // Keep it to a single clean line to prevent run-on garbage
      .split("<|endoftext|>")[0]
      .trim();

    // 5. Fallback for failed generations
    if (!response || response.length < 2) {
      response = "I'm listening. Tell me more about that?";
    }

    self.postMessage({ type: "response", text: response });
  }
};
