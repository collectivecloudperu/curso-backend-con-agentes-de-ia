import { z } from "zod";

export const toolChatSchema = z.object({

    prompt: z.string().trim().min(1, "El prompt es obligatorio").max(2000),
    provider: z.enum(["gemini", "ollama"]).default("gemini"),
    model: z.string().trim().optional(),
    maxSteps: z.number().int().min(1).max(6).default(4),
});

export type ToolChatInput = z.infer<typeof toolChatSchema>;