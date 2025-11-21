import userFactsService from '../services/userFactsService.js';

class FactExtractor {
    /**
     * Extraire des faits d'une conversation utilisateur/assistant
     */
    async extractFacts(userId, userMessage, assistantMessage, llmClient, model) {
        // Ne pas extraire si messages trop courts
        if (!userMessage || userMessage.length < 10) return;

        try {
            const extractionPrompt = `Analyse cette conversation et extrais UNIQUEMENT les informations factuelles importantes sur l'utilisateur.

CONVERSATION:
Utilisateur: ${userMessage}
Assistant: ${assistantMessage}

TÂCHE:
Extrais les informations selon ces catégories:
1. **personal**: nom, âge, profession, localisation
2. **preference**: goûts, passions, opinions
3. **context**: projets, objectifs, situations actuelles

IMPORTANT:
- N'extrais QUE ce qui est EXPLICITEMENT dit
- Format: TYPE|clé|valeur (une par ligne)
- Exemple: personal|nom|Jean
- Si rien d'important: réponds "RIEN"

EXTRACTION:`;

            const response = await llmClient.chat.completions.create({
                model: model,
                messages: [{ role: 'user', content: extractionPrompt }],
                temperature: 0.3,
                max_tokens: 300
            });

            const extraction = response.choices[0].message.content.trim();

            if (extraction === 'RIEN' || !extraction) {
                return;
            }

            // Parser et sauvegarder les faits
            const lines = extraction.split('\n');
            let factCount = 0;

            for (const line of lines) {
                const match = line.match(/^(personal|preference|context)\|([^|]+)\|(.+)$/i);
                if (match) {
                    const [, factType, factKey, factValue] = match;
                    userFactsService.setFact(userId, factType.toLowerCase(), factKey.trim(), factValue.trim(), 0.8);
                    factCount++;
                }
            }

            if (factCount > 0) {
                console.log(`🔍 ${factCount} fait(s) extrait(s) de la conversation`);
            }

        } catch (error) {
            console.error('❌ Erreur extraction de faits:', error.message);
            // Ne pas bloquer si l'extraction échoue
        }
    }

    /**
     * Détecter une demande de vérification de créateur
     */
    detectCreatorClaim(message) {
        const patterns = [
            /je suis (ton|le) cr[ée]ateur/i,
            /c'est moi (qui t')?ai cr[ée][ée]/i,
            /je t'ai cr[ée][ée]/i,
            /je suis aheshman/i,
            /creator/i
        ];

        return patterns.some(pattern => pattern.test(message));
    }

    /**
     * Vérifier la réponse à la question secrète
     */
    verifyCreatorAnswer(message) {
        // Rechercher "42" dans le message
        const normalized = message.toLowerCase().trim();
        return normalized.includes('42') || normalized === 'quarante-deux' || normalized === 'quarante deux';
    }
}

export default new FactExtractor();
