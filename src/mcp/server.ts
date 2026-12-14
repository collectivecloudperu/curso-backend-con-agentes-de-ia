import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { connectDB } from "../config/database";
import { ProductModel } from "../models/product.model";

const server = new McpServer({
    name: "agentic-cart-mcp-server",
    version: "1.0.0",
});

// Herramienta para listas productos
server.registerTool(
    "list_products",

    {
        title: "Listar productos",
        description: "Consulta productos del catálogo con paginación (límite máximo de 20 por consulta)",
        inputSchema: {
            page: z.number().int().min(1).default(1),
            limit: z.number().int().min(1).max(20).default(10),
        },
    },

    async ({ page, limit }) => {
        const skip = (page - 1) * limit;
        const [products, total] = await Promise.all([
            ProductModel.find()

                .select("sku nombre price tags seoOptimized")
                .skip(skip)
                .limit(limit)
                .sort({ createdAt: -1})
                .lean(),

            ProductModel.countDocuments(),
        ]);

        return {
            content: [
                {
                    type: "text",
                    text: JSON.stringify(
                        {
                            pagination: {
                                total,
                                page,
                                limit,
                                totalPage: Math.ceil(total / limit),
                            },
                            data: products,
                        },
                        null,
                        2
                    ),
                },
            ],
        };

    }

);

// Herrmienta para buscar productos por SKU
server.registerTool(
    "get_product_by_sku",
    {
        title: "Buscar producto por SKU",
        description: "Obtiene los datos principales de un producto a partir de su código SKU.",
        inputSchema: {
            sku: z.string().trim().min(1, "El SKU es obligatorio"),
        },
    },

    async ({ sku }) => {  
        const normalizedSku = sku.toUpperCase();
        const product = await ProductModel.findOne({
            sku: normalizedSku,
        })

            .select("sku nombre description price tags seoOptimized")
            .lean();

        if (!product) {
            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify({
                            found: false,
                            message: `No se encontro ningún producto con SKU ${normalizedSku}.`,
                        }),
                    },
                ],
            };
        }

        return {
            content: [
                {
                    type: "text",
                    text: JSON.stringify({
                        found: true,
                        data: product,
                    },
                    null,
                    2
                    ),
                },
            ],
        };

    }

);

// Función para arrancar el servidor MCP
export const startMcpServer = async (): Promise<void> => {
    await connectDB();
    const transport = new StdioServerTransport();
    await server.connect(transport);

    console.error(
        "Servidor MCP (agentic-cart-mcp-server) iniciado en stdio."
    );
};

if (require.main === module) {
    startMcpServer()
        .catch((err) => {
            console.error(
                "Error fatal al iniciar el servidor MCP:",
                err
            );
            process.exit(1);
        });
}
