import { Router } from "express";
import { getProducts, createProduct, getProductById, updateProduct, deleteProduct } from "../controllers/product.controller";

const productRoutes = Router();

// Rutas de Colección (/api/v1/products)
productRoutes.route('/') 
    .get(getProducts)
    .post(createProduct);

// Rutas individuales por ID (/api/v1/products/:id)
productRoutes.route('/:id')
    .get(getProductById)
    .put(updateProduct)
    .delete(deleteProduct);

export default productRoutes;
