import fs from 'fs';
import path from 'path';

export const loadAgentContext = (): string => {
    try {
        const filePath = path.join(process.cwd(), 'AGENTS.md');

        if (fs.existsSync(filePath)) {
            return fs.readFileSync(filePath, 'utf-8');
        }

        return '';

    } catch (error) {
        console.error('Error al cargar el contexto del agente:', error);
        return '';
    }
};