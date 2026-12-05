# AGENTS.md - Directrices del Backend Agéntico (E-commerce)

## 🎯 Propósito del Sistema
Este repositorio es una API REST modular en Node.js, Express, TypeScript y MongoDB orientada a la gestión automatizada de productos y enriquecimiento mediante agentes de IA.

## 📂 Estructura del proyecto
- `src/controller/`: Controladores HTTP y lógica de negocio
- `src/models/`: Modelos y esquemas de Mongoose.
- `src/schemas`: Contratos de validación estricta con Zod.
- `src/routes`: Enrutadores de Express.

## ⚠️ Reglas de Negocio Estrictas para Agentes
1. **Validación obligatoria:** Ningún dato generado por IA puede ser guardado en MongoDB sin pasar antes por el esquema de Zod correspondiente.
2. **Manejo de Errores:** Las respuestas HTTP debe seguir el formato estandarizado `{success: boolean, message: string, data?: any}`.
3. **Seguridad:** Nunca expongas credenciales, claves de API o datos personales en las respuestas o logs estructurados.
4. **Precios y SKUs:** El SKU debe mantenerse siempre en mayúsculas y el precio debe ser estrictamente un valor numérico positivo.