import { Request, Response, NextFunction } from "express";
import { ZodSchema, ZodError } from "zod";

export const validateBody = (schema = ZodSchema) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        try {
            req.body = schema.parse(req.body);
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                res.status(400).json({
                    success: false,
                    message: "Error de validación de contrato de datos",
                    errors: error.issues.map((issues) => ({
                        field: issues.path.join("."),
                        message: issues.message,
                    })),
                });
                return;
            }
            res
                .status(500)
                .json({
                    success: false,
                    message: "Error interno en la validación de esquema.",
                });
        }
    };
};