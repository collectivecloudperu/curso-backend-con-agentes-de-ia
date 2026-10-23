import { z } from "zod";

export const createProductSchema = z.object({
    sku: z
        .string({
            required_error: "El SKU es obligatorio",
        })
        .trim()
        .min(3, "El SKU debe tener al menos 3 caracteres")
        .toUpperCase(),

    title: z
        .string({
            required_error: "El título es obligatorio",
        })
        .trim()
        .min(3, "El título debe tener al menos 3 caracteres"),

    description: z.string().trim().optional().default([]),
    price: z
        .number({
            required_error: "El precio es obligatorio",
            invalid_type_error: "El precio debe ser un número",
        })
        .positive("El precio debe ser un valor positivo"),

    tags: z.array(z.string().trim().optional().default([])),
});

export const aiProductEnrichmentSchema = z.object({
    seoTitle: z
        .string()
        .max(60, "El título SEO no debe superar los 60 caracteres"),
    metaDescription: z
        .string()
        .max(160, "La meta descripción no debe superar los 160 caracteres"),
    suggestedTags: z
        .array(z.string())
        .min(1, "Debe sugerir al menos una etiqueta"),
    categoryProposal: z.string()
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type AIProductEnrichmentSchema = z.infer<typeof aiProductEnrichmentSchema >;