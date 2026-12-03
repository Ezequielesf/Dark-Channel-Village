```javascript
// ============================================================================
// DARK CHANNEL VILLAGE — VERCEL SERVERLESS FUNCTION (/api/agent)
// Configurado para Google Gemini API + Google Search Grounding
// Salve este arquivo exatamente como: api/agent.js no seu repositório GitHub.
// ============================================================================

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Método não permitido. Use POST.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return res.status(500).json({
            error: 'GEMINI_API_KEY não configurada nas Variáveis de Ambiente da Vercel.'
        });
    }

    try {
        const { systemPrompt, userPrompt, useSearch } = req.body;

        if (!userPrompt || !systemPrompt) {
            return res.status(400).json({ error: 'Parâmetros systemPrompt e userPrompt são obrigatórios.' });
        }

        const payload = {
            contents: [{ parts: [{ text: userPrompt }] }],
            systemInstruction: {
                parts: [{ text: systemPrompt }]
            }
        };

        if (useSearch) {
            payload.tools = [{ google_search: {} }];
        }

        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {
            return res.status(response.status).json({
                error: data.error?.message || 'Erro ao processar requisição na API do Gemini.'
            });
        }

        const candidate = data.candidates?.[0];
        const text = candidate?.content?.parts?.[0]?.text || '';

        let sources = [];
        const chunks = candidate?.groundingMetadata?.groundingChunks;
        if (chunks && Array.isArray(chunks)) {
            sources = chunks
                .filter(c => c.web?.uri && c.web?.title)
                .map(c => ({ uri: c.web.uri, title: c.web.title }));
        }

        return res.status(200).json({ text, sources });
    } catch (error) {
        console.error('Erro na Serverless Function /api/agent:', error);
        return res.status(500).json({ error: 'Erro interno no servidor ao acionar o agente.' });
    }
}
```
