import { Router } from "express";
import { processLocalPrompt } from "../controllers/ai.controller";
import { agentWithContextTask, enrichProductWithAI, processCloudPrompt } from "../controllers/cloudAI.controller";
import { handleToolChat } from "../controllers/toolChat.controller";

const aiRoutes = Router();

// Endpoint Local
aiRoutes.post('/local', processLocalPrompt);

// Endpoint Cloud
aiRoutes.post('/cloud', processCloudPrompt);

// Endpoint Enrich
aiRoutes.post("/enrich", enrichProductWithAI);

// Endpoint de contexto
aiRoutes.post("/context-task", agentWithContextTask);

// Enpoint de Tool calling nativo
aiRoutes.post("/tool-chat", handleToolChat);

export default aiRoutes;