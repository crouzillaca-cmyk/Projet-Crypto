document.addEventListener('DOMContentLoaded', () => {
    // --- Script pour le menu mobile ---
    const mobileMenuButton = document.getElementById('mobile-menu-button');
    const mobileMenu = document.getElementById('mobile-menu');

    mobileMenuButton.addEventListener('click', () => {
        mobileMenu.classList.toggle('hidden');
    });
    
    // --- Script pour la bannière Crypto ---
    fetchCryptoPrices();

    // --- Scripts pour la fonctionnalité Gemini API ---
    const modal = document.getElementById('course-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const generatePlanBtns = document.querySelectorAll('.generate-plan-btn');
    const coursePlanContent = document.getElementById('course-plan-content');
    const loadingSpinner = document.getElementById('loading-spinner');

    const coursePrompts = {
        'Débutant Crypto': "Génère un plan de cours simple sur 5 jours pour un débutant complet en cryptomonnaie. Les sujets doivent couvrir les bases de la blockchain, le Bitcoin, l'Ethereum, les portefeuilles (wallets) et comment acheter des cryptos en toute sécurité. Formate la réponse en Markdown avec des titres pour chaque jour.",
        'Trading & Analyse': "Génère un plan de cours détaillé pour une formation intermédiaire 'Trading & Analyse' en cryptomonnaie. Inclus des modules sur l'analyse technique (supports, résistances, indicateurs clés comme RSI et MACD), l'analyse fondamentale, la gestion des risques, et les stratégies de trading courantes (day trading, swing trading). Formate la réponse en Markdown.",
        'Expert DeFi': "Génère un plan de cours avancé pour une formation 'Expert DeFi'. Le plan doit couvrir les protocoles de prêt (lending), les échanges décentralisés (DEX), le yield farming, le staking liquide, les DAO et les risques associés à la DeFi. Formate la réponse en Markdown."
    };
    
    const openModal = () => {
        modal.classList.remove('hidden');
        setTimeout(() => {
            modal.classList.remove('opacity-0');
            modal.querySelector('.modal-content').classList.remove('scale-95');
        }, 10);
    };

    const closeModal = () => {
        modal.querySelector('.modal-content').classList.add('scale-95');
        modal.classList.add('opacity-0');
        setTimeout(() => {
            modal.classList.add('hidden');
        }, 300);
    };

    closeModalBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });

    generatePlanBtns.forEach(btn => {
        btn.addEventListener('click', async () => {
            const courseName = btn.dataset.course;
            const userQuery = coursePrompts[courseName];
            
            modalTitle.textContent = `Plan pour : ${courseName}`;
            coursePlanContent.innerHTML = '';
            loadingSpinner.style.display = 'block';
            openModal();

            try {
                const resultText = await callGeminiAPI(userQuery);
                coursePlanContent.innerHTML = formatResponse(resultText);
            } catch (error) {
                console.error("Error calling Gemini API:", error);
                coursePlanContent.innerHTML = `<p class="text-red-400">Désolé, une erreur est survenue lors de la génération du plan de cours. Veuillez réessayer plus tard.</p>`;
            } finally {
                loadingSpinner.style.display = 'none';
            }
        });
    });
});

// --- Fonctions ---

async function fetchCryptoPrices() {
    const tickerContainer = document.getElementById('ticker-container');
    if (!tickerContainer) {
        console.error("Erreur: L'élément 'ticker-container' est introuvable dans le DOM.");
        return;
    }
    
    console.log("Démarrage de la récupération des prix avec l'API CryptoCompare...");
    tickerContainer.innerHTML = '<p class="text-gray-400 px-4">Chargement des cours...</p>';
    // Changement d'API pour CryptoCompare, plus stable.
    const apiUrl = 'https://min-api.cryptocompare.com/data/top/mktcapfull?limit=15&tsym=USD';

    try {
        const response = await fetch(apiUrl);
        console.log("Réponse de l'API reçue:", response);

        if (!response.ok) {
            const errorBody = await response.text();
            console.error(`Erreur API: Status ${response.status}`, errorBody);
            throw new Error(`Erreur API: ${response.status}`);
        }

        const result = await response.json();
        console.log("Données JSON de l'API:", result);

        if (result.Response === 'Error') {
             console.error("Erreur renvoyée par l'API CryptoCompare:", result.Message);
             throw new Error(result.Message);
        }

        const data = result.Data;
        let tickerHTML = '';
        data.forEach(coin => {
            // Assurez-vous que les données nécessaires existent
            if (!coin.CoinInfo || !coin.RAW || !coin.RAW.USD) {
                return;
            }
            
            const coinInfo = coin.CoinInfo;
            const priceInfo = coin.RAW.USD;
            
            const priceChange = priceInfo.CHANGEPCT24HOUR;
            const changeColor = priceChange >= 0 ? 'text-green-400' : 'text-red-400';
            const changeSymbol = priceChange >= 0 ? '▲' : '▼';
            const iconUrl = `https://www.cryptocompare.com${coinInfo.ImageUrl}`;
            
            tickerHTML += `
                <div class="ticker-item text-sm">
                    <img src="${iconUrl}" alt="${coinInfo.FullName}" class="w-5 h-5 mr-2" onerror="this.style.display='none'">
                    <span class="font-bold uppercase">${coinInfo.Name}</span>
                    <span class="text-gray-300 ml-2">${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(priceInfo.PRICE)}</span>
                    <span class="${changeColor} ml-2 flex items-center">
                        ${changeSymbol} ${priceChange.toFixed(2)}%
                    </span>
                </div>
            `;
        });
        
        if(tickerHTML === '') {
            console.warn("Aucune donnée crypto à afficher dans la bannière.");
            tickerContainer.innerHTML = '<p class="text-yellow-400 px-4">Aucune donnée de prix disponible pour le moment.</p>';
            return;
        }

        tickerContainer.innerHTML = tickerHTML + tickerHTML; // Duplication pour le défilement
        console.log("Bannière de prix mise à jour avec succès.");

    } catch (error) {
        console.error("Erreur détaillée lors de la récupération des données crypto:", error);
        tickerContainer.innerHTML = '<p class="text-red-400 px-4">Impossible de charger les cours. Vérifiez la console pour les détails.</p>';
    }
}

async function callGeminiAPI(userQuery, retries = 3, delay = 1000) {
    const apiKey = "";
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
    const systemPrompt = "Vous êtes un expert en éducation sur la cryptomonnaie et la blockchain. Votre objectif est de créer des plans de cours clairs, concis et faciles à comprendre. Répondez en français.";
    const payload = {
        contents: [{ parts: [{ text: userQuery }] }],
        systemInstruction: { parts: [{ text: systemPrompt }] },
    };
    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) {
            if (response.status === 429 && retries > 0) {
                await new Promise(res => setTimeout(res, delay));
                return callGeminiAPI(userQuery, retries - 1, delay * 2);
            }
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const result = await response.json();
        const candidate = result.candidates?.[0];
        if (candidate && candidate.content?.parts?.[0]?.text) {
            return candidate.content.parts[0].text;
        } else {
            throw new Error("Réponse inattendue de l'API Gemini.");
        }
    } catch (error) {
        console.error("Fetch error:", error);
        if (retries > 0) {
            await new Promise(res => setTimeout(res, delay));
            return callGeminiAPI(userQuery, retries - 1, delay * 2);
        }
        throw error;
    }
}

function formatResponse(text) {
    let html = text
        .replace(/^### (.*$)/gim, '<h3 class="text-xl font-bold text-cyan-400 mt-4 mb-2">$1</h3>')
        .replace(/^## (.*$)/gim, '<h2 class="text-2xl font-bold text-cyan-400 mt-6 mb-3">$1</h2>')
        .replace(/^# (.*$)/gim, '<h1 class="text-3xl font-bold text-cyan-400 mt-8 mb-4">$1</h1>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/^\* (.*$)/gim, '<li class="ml-4 mb-1 list-disc">$1</li>');
    // Enveloppe les groupes de li dans un seul ul
    html = html.replace(/(<li class="ml-4 mb-1 list-disc">.*?<\/li>)+/gs, '<ul>$&</ul>');
    return html.replace(/\n/g, '<br>');
}



