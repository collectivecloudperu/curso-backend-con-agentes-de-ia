import { Request, Response } from "express";
import { ProductModel } from "../models/product.model";
import { success } from "zod";

// Obtenemos los productos
export const getProducts = async (req: Request, res: Response): Promise<void> => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const skip = (page - 1) * limit;

        const [products, total] = await Promise.all([
            ProductModel.find().skip(skip).limit(limit).sort({ createdAt: -1 }),
            ProductModel.countDocuments()
        ]);

        res.json({
            success: true,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            },
            data: products
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Error al obtener la lista de productos',
            error: error.message
        })
    }
}

// Crear un producto
export const createProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const { sku, nombre, description, price, tags } = req.body;

        const numericPrice = Number(price);

        if(!sku || !nombre || price === undefined || isNaN(numericPrice)) {
            res.status(400).json({
                success: false,
                message: 'Los campos SKU, Título y Precio son obligatorios'
            });
            return;
        }

        const newProduct = new ProductModel({
            sku,
            nombre,
            description: description || '',
            price: numericPrice,
            tags: tags || [],
            seoOptimized: false
        });

        const savedProduct = await newProduct.save();

        res.status(201).json({
            success: true,
            message: 'Producto guardado con éxito en la base de datos.',
            data: savedProduct
        });
    } catch (error: any) {
        if (error.code === 11000) {
            res.status(400).json({
                success: false,
                message: 'Error al crear el producto, este ya fue registrado.',
                error: error.message
            });
            return;
        }
        res.status(500).json({
            success: false,
            message: 'Error al crear el producto en el servidor',
            error: error.message
        });
    }
};

// Obtener un producto por su ID
export const getProductById = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const product = await ProductModel.findById(id);

        if (!product) {
            res.status(404).json({
                success: false,
                message: 'Producto no encontrado'
            });
            return;
        }

        res.json({ success: true, data: product });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'ID no válido o error de servidor',
            error: error.message
        });
    }

}

// Actualizar producto
export const updateProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const updateProduct = await ProductModel.findByIdAndUpdate(
            id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!updateProduct) {
            res.status(404).json({
                success: false,
                message: 'Producto no encontrado para actualizar'
            });
            return;
        }

        res.json({
            success: true,
            message: 'Producto actualizado con éxito',
            data: updateProduct
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Error al actualizar el producto',
            error: error.message
        });
    }
}

// Eliminar un producto
export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const deleteProduct = await ProductModel.findByIdAndDelete(id);

        if (!deleteProduct) {
            res.status(404).json({
                success: false,
                message: 'Producto no encontrado para eliminar'
            });
            return;
        }

        res.json({
            success: true,
            message: 'Producto eliminado correctamente de la base de datos'
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Error al eliminar el producto',
            error: error.message
        });
    }
}