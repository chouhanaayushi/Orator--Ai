
import { pipeline, env } from "@huggingface/transformers";

env.allowLocalModels = false;

const loadModel = () =>
  pipeline(
    "text2text-generation",
    "Xenova/flan-t5-small",
    {
      device: "wasm",
      dtype: "q8",
    }
  );

let modelPromise: ReturnType<typeof loadModel> | null = null;

export async function getAIFeedback(text: string): Promise<string> {
  if (!text.trim()) {
    throw new Error("Please enter your speech first.");
  }

  try {
    modelPromise ??= loadModel();

    const coach = await modelPromise;

    const result: unknown = await coach(
      `Correct the grammar of this English text: ${text}`,
      {
        max_new_tokens: 200,
      }
    );

    let output: unknown = result;

    while (Array.isArray(output)) {
      output = output[0];
    }

    if (
      typeof output === "object" &&
      output !== null &&
      "generated_text" in output &&
      typeof output.generated_text === "string"
    ) {
      return output.generated_text;
    }

    throw new Error("AI returned no text.");
  } catch (error) {
    modelPromise = null;
    console.error("AI Coach Error:", error);
    throw error;
  }
}
