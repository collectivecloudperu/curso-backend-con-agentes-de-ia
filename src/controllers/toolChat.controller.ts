import type { Request, Response } from "express";
import { GoogleGenAI, Type, type Content, type FunctionDeclaration } from "@google/genai";
import { toolChatSchema } from "../schemas/toolChat.schema";
import { AGENT_TOOL_DEFINITIONS, executeAgentTool } from "../utils/agentTools";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434";

const geminiDeclarations: FunctionDeclaration[] = [
    {
        name: "list_products",
        description: AGENT_TOOL_DEFINITIONS[0].description,
        parameters: {
            type: Type.OBJECT,
            properties: {
                page: { type: Type.INTEGER, description: "Número de página (mínimo 1)" },
                limit: { type: Type.INTEGER, description: "Cantidad de items (1 a 20)" },
            },
        },
    },
    {
        name: "get_product_by_sku",
        description: AGENT_TOOL_DEFINITIONS[1].description,
        parameters: {
            type: Type.OBJECT,
            properties: {
                sku: { type: Type.STRING, description: "Código SKU del producto, ej. 000001" },
            },
            required: ["sku"],
        },
    },
];

const runGeminiToolLoop = async (prompt: string, modelName: string, maxSteps: number) => {
    const contents: Content[] = [{ role: "user", parts: [{ text: prompt }] }];
    const toolTrace: Array<{ tool: string; args: unknown; ok: boolean }> = [];

    for (let step = 0; step < maxSteps; step++) {
        const response = await ai.models.generateContent({
            model: modelName,
            contents,
            config: {
                systemInstruction:
                    "Eres un asistente de e-commerce. Usa las herramientas disponibles para consultar el catálogo antes de responder sobre SKUs, precios o stock.",
                tools: [{ functionDeclarations: geminiDeclarations }],
            },
        });

        const calls = response.functionCalls ?? [];

        if (calls.length === 0) {
            return {
                output: response.text ?? "",
                toolTrace,
                steps: step + 1,
            };
        }

        // Conserva el Content original del candidato (incluyendo thoughtSignature si viene)
        const modelContent = response.candidates?.[0]?.content;
        if (modelContent) {
            contents.push(modelContent);
        } else {
            contents.push({
                role: "model",
                parts: calls.map((call) => ({ functionCall: call })),
            });
        }

        const responseParts = await Promise.all(
            calls.map(async (call) => {
                const name = call.name ?? "";
                const args = call.args ?? {};
                try {
                    const result = await executeAgentTool(name, args);
                    toolTrace.push({ tool: name, args, ok: true });
                    return {
                        functionResponse: {
                            name,
                            response: result,
                        },
                    };
                } catch (error) {
                    const message = error instanceof Error ? error.message : "Error de ejecución";
                    toolTrace.push({ tool: name, args, ok: false });
                    return {
                        functionResponse: {
                            name,
                            response: { error: message },
                        },
                    };
                }
            })
        );

        contents.push({ role: "user", parts: responseParts });
    }

    return {
        output: "Se alcanzó el límite de iteraciones de herramientas sin respuesta final.",
        toolTrace,
        steps: maxSteps,
    };
};

const runOllamaToolLoop = async (prompt: string, modelName: string, maxSteps: number) => {
    const messages: Array<Record<string, unknown>> = [
        {
            role: "system",
            content:
                "Eres un asistente de e-commerce. Usa las herramientas disponibles para consultar el catálogo antes de responder.",
        },
        { role: "user", content: prompt },
    ];

    const ollamaTools = AGENT_TOOL_DEFINITIONS.map((tool) => ({
        type: "function",
        function: {
            name: tool.name,
            description: tool.description,
            parameters: tool.parameters,
        },
    }));

    const toolTrace: Array<{ tool: string; args: unknown; ok: boolean }> = [];

    for (let step = 0; step < maxSteps; step++) {
        const res = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                model: modelName,
                messages,
                tools: ollamaTools,
                stream: false,
            }),
        });

        if (!res.ok) {
            const errText = await res.text();
            throw new Error(`Ollama HTTP ${res.status}: ${errText}`);
        }

        const data = (await res.json()) as {
            message?: {
                content?: string;
                tool_calls?: Array<{
                    function?: { name?: string; arguments?: Record<string, unknown> };
                }>;
            };
        };

        const assistantMsg = data.message ?? {};
        const toolCalls = assistantMsg.tool_calls ?? [];

        if (toolCalls.length === 0) {
            return {
                output: assistantMsg.content ?? "",
                toolTrace,
                steps: step + 1,
            };
        }

        messages.push({
            role: "assistant",
            content: assistantMsg.content ?? "",
            tool_calls: toolCalls,
        });

        for (const call of toolCalls) {
            const name = call.function?.name ?? "";
            const args = call.function?.arguments ?? {};
            try {
                const result = await executeAgentTool(name, args);
                toolTrace.push({ tool: name, args, ok: true });
                messages.push({
                    role: "tool",
                    tool_name: name,
                    content: JSON.stringify(result),
                });
            } catch (error) {
                const message = error instanceof Error ? error.message : "Error de ejecución";
                toolTrace.push({ tool: name, args, ok: false });
                messages.push({
                    role: "tool",
                    tool_name: name,
                    content: JSON.stringify({ error: message }),
                });
            }
        }
    }

    return {
        output: "Se alcanzó el límite de iteraciones de herramientas en Ollama.",
        toolTrace,
        steps: maxSteps,
    };
};

export const handleToolChat = async (req: Request, res: Response): Promise<void> => {
    const parsed = toolChatSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({
            success: false,
            message: "Payload inválido",
            data: parsed.error.flatten(),
        });
        return;
    }

    const { prompt, provider, model, maxSteps } = parsed.data;

    try {
        const result =
            provider === "gemini"
                ? await runGeminiToolLoop(prompt, model ?? "gemini-2.5-flash", maxSteps)
                : await runOllamaToolLoop(prompt, model ?? "qwen2.5-coder:7b", maxSteps);

        res.status(200).json({
            success: true,
            message: "Ejecución completada",
            data: {
                provider,
                model: model ?? (provider === "gemini" ? "gemini-2.5-flash" : "qwen2.5-coder:7b"),
                ...result,
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Error interno en tool calling";
        res.status(500).json({
            success: false,
            message,
        });
    }
};