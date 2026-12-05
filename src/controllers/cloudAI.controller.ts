import { Request, Response } from "express";
import { cloudAI } from "../config/gemini";
import { aiProductEnrichmentSchema } from "../schemas/product.schema";
import { loadAgentContext } from "../utils/contextLoader";
import { success } from "zod";

export const agentWithContextTask = async (req: Request, res: Response):Promise<void> => {

    const { task } = req.body;

    const projectContext = loadAgentContext();

    try {
        const response = await cloudAI.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Basándote estrictamente en las directrices del proyecto:\n\n${projectContext}\n\nTarea a resolver: ${task}`,
            config: {
                temperature: 0.2,
            },
        });

        res.json({
            success: true,
            agent: "Context-Aware-Agent",
            output: response.text ? response.text.trim() : "Sin respuesta",
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: "Error en la ejecución del agente con contexto.",
            error: error.message,
        });
    }
};


export const enrichProductWithAI = async (
    req: Request,
    res: Response,
): Promise<void> => {
    const { title, description } = req.body;

    if (!title) {
        res.status(400).json({
            success: false,
            message: "El título del producto es requerido.",
        });
        return;
    }

    let response;

    try {
        response = await cloudAI.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Analiza el producto "${title}" con descripción "${description || ""}".
            Reglas estrictas:
            1. "seoTitle": Título SEO atractivo de MÁXIMO 50 caracteres.
            2. "metaDescription": Resumen SEO de MÁXIMO 150 caracteres.
            3. "suggestedTags": Lista de 3 a 5 palabras clave.
            4. "categoryProposal": Categoría principal del producto.`,
            
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: "OBJECT",
                    properties: {
                        seoTitle: { type: "STRING" },
                        metaDescription: { type: "STRING" },
                        suggestedTags: { type: "ARRAY", items: { type: "STRING" } },
                        categoryProposal: { type: "STRING" },
                    },
                    required: [
                        "seoTitle",
                        "metaDescription",
                        "suggestedTags",
                        "categoryProposal",
                    ],
                },
            },
        });
    } catch (error: any) {
        res.status(503).json({
            success: false,
            message: "El servicio de IA (Gemini) no está disponible en este momento. Inténtalo de nuevo.",
            error: error.message,
        });
        return;
    }

    try {
        const rawText = response.text || "{}";
        const validateOutput = aiProductEnrichmentSchema.parse(
            JSON.parse(rawText),
        );

        res.json({
            success: true,
            agent: "Gemini-2.5-Flash-Enricher",
            data: validateOutput,
        });
    } catch (error: any) {
        res.status(422).json({
            success: false,
            message: "La respuesta generada por la IA no cumplió con el contrato de datos Zod.",
            error: error.message,
        });
    }
};

export const processCloudPrompt = async (
    req: Request,
    res: Response,    
): Promise<void>=> {
    const { prompt } = req.body;

    if (!prompt) {
        res.status(400).json({
            success: false,
            message: "El prompt es requerido para el agente cloud.",
        });
        return;
    }

    try {
        const response = await cloudAI.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                temperature: 0.4,
            },
        });

        res.json({
            success: true,
            agent: "Gemini-2.5-Flash-Cloud",
            output: response.text
            ? response.text.trim()
            : "Sin respuesta del modelo",
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: "Error al conectar con el servicio cloud de Gemini.",
            error: error.message,
        });
    }
};