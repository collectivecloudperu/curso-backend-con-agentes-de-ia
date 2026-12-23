import { properties, z } from "zod";
import { ProductModel } from "../models/product.model";
import { required } from "zod/mini";

// Argumentos de "list_products"
const listProductsArgsSchema = z.object({
    page: z.number().int().min(1).default(1),
    limit: z.number().int().min(1).max(20).default(10),
});

// Argumentos de "get_product_by_sku"
const getProductBySkuArgsSchema = z.object({
    sku: z.string().trim().min(1),
});

export type AgentToolName = "list-products" | "get_product_by_sku";

export const AGENT_TOOL_DEFINITIONS = [
    {
        name: "list_products" as const,
        description: "Lista productos del catálogo con paginación (máximo 20 por página).",
        parameters: {
            type: "object",
            properties: {
                page: {
                    type: "integer",
                    description: "Número de página (mínimo 1)",
                    default: 1,
                },
                limit: {
                    type: "integer",
                    description: "Cantidad de items (1 a 20)",
                    default: 10,
                },
            },
            required: [],
        }
    },
    {
        name: "get_product_by_sku" as const,
        description: "Busca un producto del catálogo por su código SKU.",
        parameters: {
            type: "object",
            properties: {
                sku: {
                    type: "string",
                    description: "código SKU del producto, ej. 000001",
                },
            },
            required: ["sku"],
        },
    },    
];

export const executeAgentTool = async (
    name: string,
    rawArgs: unknown,
): Promise<Record<string, unknown>> => {
    if (name === "list_products") {
        const { page, limit } = listProductsArgsSchema.parse(rawArgs ?? {});
        const skip = (page - 1) * limit;

        const [products, total] = await Promise.all([
            ProductModel.find()
                .select("sku nombre price tags seoOptimized")
                .skip(skip)
                .limit(limit)
                .sort({ createdAt: -1 })
                .lean(),
            ProductModel.countDocuments(),
        ]);

        return {
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
            data: products,
        };
    }

    if (name === "get_product_by_sku") {
        const { sku } = getProductBySkuArgsSchema.parse(rawArgs ?? {});
        const normalizedSku = sku.toUpperCase(); 
        const product = await ProductModel.findOne({ sku: normalizedSku })
        .select("sku nombre description price tags seoOptimized")
        .lean();

        if (!product) {
            return {
                found: false,
                message: `No se encontró ningún producto con SKU ${normalizedSku}.`,
            };
        }

        return { foubd: true, data: product };

    }

    throw new Error(`Herramienta no soportada: ${name}`);

}