/**
 * ============================================================================
 * CONCOURS MICUICS — ÉDITION DE NOËL (SCRIPT.JS)
 * ============================================================================
 */

const CONFIG = {
    // 1. Lien du Google Sheet des commandes :
    sheetUrl: 'https://docs.google.com/spreadsheets/d/1iWh2_BLIYCdNpGOEPMAvyOyQ-QoZsdJCaOq4k5triv0/edit?usp=sharing',

    // 2. Lien du Google Form pour commander des mi-cuits :
    orderFormUrl: 'https://forms.gle/4hNcV8PPubRFphjv7',

    // 3. Colonnes du Google Sheet (détection automatique activée si null) :
    // Dans votre Sheet "Commandes" :
    // Col A(0)=Traitée | B(1)=Horodateur | C(2)=Prénom | D(3)=Nom | E(4)=Téléphone | F(5)=Nombre | G(6)=Heure | H(7)=Livraison | I(8)=Équipe
    teamColumnIndex: null,       // Détecte automatiquement la colonne "Équipe" (index 8)
    quantityColumnIndices: null, // Détecte automatiquement la colonne "Nombre" (index 5)

    // 4. Les 3 Lots du Podium de Noël :
    prizes: [
        {
            rank: 1,
            class: 'gold',
            badgeText: '🥇 1er Prix • Or',
            tag: 'Lot Collector',
            title: 'Table de Coin-Coin Personnalisée',
            subtitle: 'Peinte & personnalisée par l’asso Gribouille 🎨',
            description: 'Table de coin-coin pliante 100 % personnalisée par les artistes de l’association Gribouille — le trophée ultime pour l’équipe qui aura commandé le plus de micuics !',
            image: 'table_coincoin.png',
            fallbackSvg: createCoinCoinTableSvg()
        },
        {
            rank: 2,
            class: 'silver',
            badgeText: '🥈 2e Prix • Argent',
            tag: 'Lot High-Tech',
            title: 'Smart TV Hisense 32"',
            subtitle: 'Modèle 2026 • Dolby Audio & Smart TV',
            description: 'Télévision Smart TV LED Hisense 32" (Modèle 2026) avec améliorateur de couleurs, Dolby Audio et partage de contenu intégré !',
            image: 'tv.png',
            fallbackSvg: createTvSvg()
        },
        {
            rank: 3,
            class: 'bronze',
            badgeText: '🥉 3e Prix • Bronze',
            tag: 'Lot Festif',
            title: 'Appareil à Raclette 8 Personnes',
            subtitle: 'Russell Hobbs • Raclette, Grill & Pierre',
            description: 'Appareil à raclette multifonction Russell Hobbs (8 poêlons) avec plaque grill et pierre à griller en granit naturel — indispensable pour les soirées d’hiver !',
            image: 'raclette.png',
            fallbackSvg: createRacletteSvg()
        }
    ],

    // Intervalle de rafraîchissement automatique (en ms)
    refreshIntervalMs: 60000
};

// --- ILLUSTRATIONS SVG DE SECOURS ---
function createTvSvg() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 180" width="260" height="180">
        <rect x="28" y="24" width="204" height="118" rx="10" fill="#111920" stroke="#ffe28a" stroke-width="4"/>
        <text x="130" y="90" text-anchor="middle" fill="#ffe28a" font-family="sans-serif" font-weight="bold" font-size="18">📺 Smart TV 32"</text>
    </svg>`;
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

function createRacletteSvg() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 180" width="260" height="180">
        <rect x="28" y="24" width="204" height="118" rx="10" fill="#1e2923" stroke="#d4e4f7" stroke-width="4"/>
        <text x="130" y="90" text-anchor="middle" fill="#ffe28a" font-family="sans-serif" font-weight="bold" font-size="18">🧀 Appareil à Raclette</text>
    </svg>`;
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

function createCoinCoinTableSvg() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 180" width="260" height="180">
        <rect x="28" y="24" width="204" height="118" rx="10" fill="#2c1810" stroke="#eca56c" stroke-width="4"/>
        <text x="130" y="90" text-anchor="middle" fill="#ffe28a" font-family="sans-serif" font-weight="bold" font-size="16">🎨 Table Coin-Coin</text>
    </svg>`;
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

document.addEventListener('DOMContentLoaded', () => {
    const remainingCountSpan = document.querySelector('#remaining-count span');
    const thirdStatIcon = document.getElementById('third-stat-icon');
    const thirdStatLabel = document.getElementById('third-stat-label');
    const totalOrderedSpan = document.getElementById('total-ordered-count');
    const teamsCountSpan = document.getElementById('teams-count');
    const podiumContainer = document.getElementById('podium');
    const leaderboardList = document.getElementById('leaderboard-list');
    const warningEl = document.getElementById('stock-warning');
    const loadingIndicator = document.getElementById('loading-indicator');
    const lastUpdatedEl = document.getElementById('last-updated');
    const searchInput = document.getElementById('team-search');
    const clearSearchBtn = document.getElementById('clear-search');
    const emptySearchState = document.getElementById('empty-search-state');
    const refreshBtn = document.getElementById('refresh-btn');
    const orderButton = document.getElementById('order-button');

    // Modal elements
    const popupModal = document.getElementById('popupModal');
    const popupClose = document.getElementById('popupClose');
    const popupImage = document.getElementById('popupImage');
    const popupRankBadge = document.getElementById('popupRankBadge');
    const popupTitle = document.getElementById('popupTitle');
    const popupDescription = document.getElementById('popupDescription');

    if (orderButton && CONFIG.orderFormUrl) {
        orderButton.href = CONFIG.orderFormUrl;
    }

    let allParticipants = [];

    // --- 1. GÉNÉRATION DES FLOCONS DE NEIGE ---
    initSnowflakes();

    function initSnowflakes() {
        const snowContainer = document.getElementById('snow-container');
        if (!snowContainer) return;
        const symbols = ['❄', '❅', '❆', '•'];
        const flakeCount = 34;

        for (let i = 0; i < flakeCount; i++) {
            const flake = document.createElement('div');
            flake.className = 'snowflake';
            flake.textContent = symbols[i % symbols.length];

            const left = Math.random() * 100;
            const duration = 9 + Math.random() * 11;
            const delay = Math.random() * -18;
            const size = 0.7 + Math.random() * 1.15;
            const opacity = 0.35 + Math.random() * 0.55;
            const drift = (Math.random() - 0.5) * 130;

            flake.style.left = `${left}%`;
            flake.style.fontSize = `${size}rem`;
            flake.style.animationDuration = `${duration}s`;
            flake.style.animationDelay = `${delay}s`;
            flake.style.setProperty('--flake-opacity', opacity.toFixed(2));
            flake.style.setProperty('--flake-drift', `${drift.toFixed(0)}px`);

            snowContainer.appendChild(flake);
        }
    }

    // --- 2. GESTION DU MODAL D'APERÇU DES LOTS ---
    function openPrizeModal(prize) {
        if (!popupModal) return;
        popupRankBadge.textContent = prize.badgeText;
        popupTitle.textContent = prize.title;
        popupDescription.textContent = prize.description;

        popupImage.onerror = () => {
            popupImage.onerror = null;
            popupImage.src = prize.fallbackSvg;
        };
        popupImage.src = prize.image;
        popupImage.alt = prize.title;

        popupModal.classList.remove('hidden');
        popupModal.setAttribute('aria-hidden', 'false');
    }

    function closePopup() {
        if (!popupModal) return;
        popupModal.classList.add('hidden');
        popupModal.setAttribute('aria-hidden', 'true');
    }

    if (popupClose && popupModal) {
        popupClose.addEventListener('click', closePopup);
        popupModal.addEventListener('click', (e) => {
            if (e.target === popupModal) closePopup();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !popupModal.classList.contains('hidden')) {
                closePopup();
            }
        });
    }

    // --- 3. ANIMATION DE COMPTAGE ---
    function animateCountUp(element, target) {
        if (!element) return;
        const startValue = parseInt(element.textContent, 10) || 0;
        if (startValue === target) {
            element.textContent = target;
            return;
        }
        const duration = 1100;
        const startTime = performance.now();

        function updateCount(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(startValue + (target - startValue) * eased);
            element.textContent = current;
            if (progress < 1) {
                requestAnimationFrame(updateCount);
            } else {
                element.textContent = target;
            }
        }
        requestAnimationFrame(updateCount);
    }

    // --- 4. CHARGEMENT DU GOOGLE SHEET (COMPATIBLE LOCAL file:// ET HÉBERGÉ https://) ---
    function extractSheetInfo(rawUrl) {
        const trimmed = (rawUrl || '').trim();
        const idMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
        if (idMatch && idMatch[1] && idMatch[1] !== 'e') {
            const gidMatch = trimmed.match(/[#&?]gid=([0-9]+)/);
            return {
                sheetId: idMatch[1],
                gid: gidMatch ? gidMatch[1] : null
            };
        }
        return null;
    }

    // Fallback JSONP via balise <script> : fonctionne même en ouvrant index.html en double-clic (file://) sans blocage CORS
    function fetchSheetViaJsonp(sheetId, gid) {
        return new Promise((resolve, reject) => {
            const callbackName = '__micuicsSheetCb_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
            const script = document.createElement('script');
            const gidParam = gid ? `&gid=${gid}` : '';
            let timeoutId = null;

            function cleanup() {
                if (timeoutId) clearTimeout(timeoutId);
                delete window[callbackName];
                if (script.parentNode) {
                    script.parentNode.removeChild(script);
                }
            }

            window[callbackName] = (response) => {
                cleanup();
                if (!response || response.status === 'error' || !response.table) {
                    reject(new Error('Réponse Google Sheet invalide.'));
                    return;
                }

                const cols = response.table.cols || [];
                const headerRow = cols.map(col => (col && col.label ? String(col.label).trim() : ''));
                const dataRows = (response.table.rows || []).map(row => {
                    const cells = (row && row.c) ? row.c : [];
                    return cols.map((_, idx) => {
                        const cell = cells[idx];
                        if (!cell) return '';
                        if (cell.f !== undefined && cell.f !== null) return String(cell.f).trim();
                        if (cell.v !== undefined && cell.v !== null) return String(cell.v).trim();
                        return '';
                    });
                });

                resolve([headerRow, ...dataRows]);
            };

            script.onerror = () => {
                cleanup();
                reject(new Error('Échec du chargement JSONP du Google Sheet.'));
            };

            timeoutId = setTimeout(() => {
                cleanup();
                reject(new Error('Délai dépassé lors de la connexion au Google Sheet.'));
            }, 10000);

            script.src = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?headers=1&tqx=responseHandler:${callbackName}${gidParam}&_=${Date.now()}`;
            document.head.appendChild(script);
        });
    }

    async function fetchSheetRows(rawUrl) {
        const info = extractSheetInfo(rawUrl);

        // Si on est en local (file://), fetch() est bloqué par la politique CORS du navigateur : on passe directement par JSONP
        if (info && window.location.protocol === 'file:') {
            return await fetchSheetViaJsonp(info.sheetId, info.gid);
        }

        // Sur http:// ou https://, on tente d'abord l'export CSV direct puis on bascule sur JSONP en secours
        const candidateUrls = [];
        if (info) {
            const gidParam = info.gid ? `&gid=${info.gid}` : '';
            candidateUrls.push(`https://docs.google.com/spreadsheets/d/${info.sheetId}/gviz/tq?tqx=out:csv${gidParam}`);
            candidateUrls.push(`https://docs.google.com/spreadsheets/d/${info.sheetId}/export?format=csv${gidParam}`);
        } else if (rawUrl) {
            candidateUrls.push(rawUrl.trim());
        }

        for (const baseUrl of candidateUrls) {
            try {
                const separator = baseUrl.includes('?') ? '&' : '?';
                const response = await fetch(`${baseUrl}${separator}timestamp=${Date.now()}`);
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const csvText = await response.text();
                return parseCsvToRows(csvText);
            } catch (err) {
                // Essayer la méthode suivante
            }
        }

        if (info) {
            return await fetchSheetViaJsonp(info.sheetId, info.gid);
        }

        throw new Error('Impossible de charger le Google Sheet.');
    }

    // --- 5. PARSEUR CSV ROBUSTE & AGRÉGATION (SOMME PAR ÉQUIPE) ---
    function parseCsvLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            const nextChar = line[i + 1];

            if (char === '"') {
                if (inQuotes && nextChar === '"') {
                    current += '"';
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (char === ',' && !inQuotes) {
                result.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }
        result.push(current.trim());
        return result;
    }

    function parseCsvToRows(csvText) {
        return csvText
            .replace(/\r\n/g, '\n')
            .replace(/\r/g, '\n')
            .split('\n')
            .filter(row => row.trim() !== '')
            .map(parseCsvLine);
    }

    function parseRowsAndAggregate(rows) {
        if (!rows || rows.length === 0) {
            return {
                participants: [],
                remainingCount: null,
                totalOrdersCount: 0,
                totalMiCuitsOrdered: 0
            };
        }

        // A. Recherche optionnelle d'une cellule "Micuics restants" dans le Sheet
        let remainingCount = null;
        for (let r = 0; r < rows.length; r++) {
            for (let c = 0; c < rows[r].length; c++) {
                const cell = (rows[r][c] || '').trim();
                const lower = cell.toLowerCase();

                if (lower.includes('restant')) {
                    const below = rows[r + 1] && rows[r + 1][c] ? parseInt(rows[r + 1][c], 10) : NaN;
                    const right = rows[r][c + 1] ? parseInt(rows[r][c + 1], 10) : NaN;
                    if (!isNaN(below)) remainingCount = below;
                    else if (!isNaN(right)) remainingCount = right;
                }
            }
        }

        // B. Détection intelligente des colonnes "Équipe" et "Nombre (Quantité)"
        const headerRow = rows[0].map(h => (h || '').toLowerCase().trim());
        let teamCol = CONFIG.teamColumnIndex;
        let qtyCols = CONFIG.quantityColumnIndices;

        if (teamCol === null) {
            // Priorité absolue à la colonne "Équipe" (pour ne pas la confondre avec la colonne "Nom" du client !)
            let detectedTeamCol = headerRow.findIndex(h => /équipe|equipe|team|appart|groupe/.test(h));
            if (detectedTeamCol === -1) {
                detectedTeamCol = headerRow.findIndex(h => /^nom\b|participant/.test(h));
            }
            teamCol = detectedTeamCol !== -1 ? detectedTeamCol : 0;
        }

        if (!Array.isArray(qtyCols) || qtyCols.length === 0) {
            const detectedQtyCols = [];
            headerRow.forEach((h, idx) => {
                if (idx === teamCol) return;
                // Ignorer les colonnes qui ne sont pas des quantités de mi-cuits
                if (/traitée|traitee|horodateur|timestamp|date|prénom|prenom|^nom$|téléphone|telephone|mail|heure|livraison|restant|total micui/.test(h)) {
                    return;
                }
                if (/nombre|quantit|mi-?cuit|micuic|total|nb|score|commande/.test(h)) {
                    detectedQtyCols.push(idx);
                }
            });
            qtyCols = detectedQtyCols.length > 0 ? detectedQtyCols : [1];
        }

        // C. Parcours des commandes & Somme des mi-cuits par équipe
        const teamMap = new Map();
        let totalOrdersCount = 0;
        let totalMiCuitsOrdered = 0;

        for (let r = 1; r < rows.length; r++) {
            const row = rows[r];

            // Calcul du nombre de mi-cuits sur cette ligne
            let rowSum = 0;
            for (const colIdx of qtyCols) {
                const rawVal = (row[colIdx] || '').replace(',', '.').trim();
                const num = parseFloat(rawVal);
                if (!isNaN(num) && num > 0) {
                    rowSum += num;
                }
            }

            if (rowSum <= 0) continue;

            const roundedQty = Math.round(rowSum);
            totalOrdersCount += 1;
            totalMiCuitsOrdered += roundedQty;

            const rawTeamName = (row[teamCol] || '').trim();
            // Si le champ Équipe est vide (ou juste "-"), on ne l'ajoute pas comme équipe mais on compte ses mi-cuits dans le total
            if (!rawTeamName || /^[-/]+$/.test(rawTeamName)) continue;
            if (/^(total|somme|sous-total)\b/i.test(rawTeamName)) continue;

            // Normalisation pour regrouper les variantes (ex: "4B508", "4b508", "4B508 ")
            const normalizedKey = rawTeamName.toUpperCase().replace(/\s+/g, ' ');
            if (teamMap.has(normalizedKey)) {
                const existing = teamMap.get(normalizedKey);
                existing.score += roundedQty;
                existing.orders += 1;
            } else {
                teamMap.set(normalizedKey, {
                    name: rawTeamName,
                    score: roundedQty,
                    orders: 1
                });
            }
        }

        const participants = Array.from(teamMap.values());
        participants.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'fr'));

        return {
            participants,
            remainingCount,
            totalOrdersCount,
            totalMiCuitsOrdered
        };
    }

    // --- 6. CHARGEMENT & CONSTRUCTION DU CLASSEMENT ---
    async function fetchDataAndBuildLeaderboard() {
        try {
            if (loadingIndicator) loadingIndicator.classList.remove('hidden');

            const rows = await fetchSheetRows(CONFIG.sheetUrl);
            const {
                participants,
                remainingCount,
                totalOrdersCount,
                totalMiCuitsOrdered
            } = parseRowsAndAggregate(rows);

            allParticipants = participants;

            animateCountUp(totalOrderedSpan, totalMiCuitsOrdered);
            animateCountUp(teamsCountSpan, participants.length);

            // Si le Sheet contient une cellule "Micuics restants", on l'affiche ;
            // sinon on affiche le nombre de commandes passées
            if (remainingCount !== null && !isNaN(remainingCount)) {
                if (thirdStatIcon) thirdStatIcon.textContent = '🍪';
                if (thirdStatLabel) thirdStatLabel.textContent = 'Micuics restants';
                animateCountUp(remainingCountSpan, remainingCount);
                if (remainingCount <= 0) {
                    warningEl.classList.remove('hidden');
                } else {
                    warningEl.classList.add('hidden');
                }
            } else {
                if (thirdStatIcon) thirdStatIcon.textContent = '📦';
                if (thirdStatLabel) thirdStatLabel.textContent = 'Commandes passées';
                animateCountUp(remainingCountSpan, totalOrdersCount);
                warningEl.classList.add('hidden');
            }

            buildPodium(participants);
            renderFilteredLeaderboard();

            if (lastUpdatedEl) {
                const now = new Date();
                const timeStr = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                lastUpdatedEl.textContent = `En direct • màj ${timeStr}`;
            }

            if (loadingIndicator) loadingIndicator.classList.add('hidden');
        } catch (error) {
            console.error('Impossible de charger le classement :', error);
            if (remainingCountSpan) remainingCountSpan.textContent = '—';
            if (loadingIndicator) {
                loadingIndicator.innerHTML = '<span>⚠️ Impossible de récupérer le Google Sheet. Vérifiez que son accès est bien réglé sur « Tous les utilisateurs disposant du lien ».</span>';
            }
            buildPodium([]);
        }
    }

    // --- 7. CONSTRUCTION DU PODIUM & DES 3 LOTS ---
    function buildPodium(participants) {
        podiumContainer.innerHTML = '';

        CONFIG.prizes.forEach((prize, index) => {
            const participant = participants[index] || null;
            const placeDiv = document.createElement('div');
            placeDiv.className = `podium-place ${prize.class}`;
            placeDiv.style.animationDelay = `${index * 0.15}s`;

            placeDiv.innerHTML = `
                <div class="podium-rank-badge">${prize.badgeText}</div>

                <div class="prize-showcase" role="button" tabindex="0" aria-label="Voir le lot : ${prize.title}">
                    <button class="info-icon" type="button" aria-label="Détails sur le lot" aria-expanded="false">i</button>
                    <div class="info-tooltip">${prize.description}</div>

                    <div class="img-wrapper">
                        <img class="prize-img" src="${prize.image}" alt="${prize.title}">
                    </div>
                    <span class="prize-label-tag">${prize.tag}</span>
                    <div class="prize-title">${prize.title}</div>
                    <div class="prize-subtitle">${prize.subtitle}</div>
                </div>

                <div class="podium-team-box">
                    <div class="podium-team-label">Équipe en tête</div>
                    <h3 class="${participant ? '' : 'placeholder-name'}">
                        ${participant ? escapeHtml(participant.name) : 'À conquérir...'}
                    </h3>
                    <div class="podium-score-pill">
                        <span class="score ${participant ? '' : 'placeholder-score'}">
                            ${participant ? participant.score : '0'}
                        </span>
                        <span class="podium-score-unit">micuics 🍫</span>
                    </div>
                </div>
            `;

            const imgEl = placeDiv.querySelector('img.prize-img');
            if (imgEl) {
                imgEl.onerror = () => {
                    imgEl.onerror = null;
                    imgEl.src = prize.fallbackSvg;
                };
            }

            const showcaseEl = placeDiv.querySelector('.prize-showcase');
            if (showcaseEl) {
                showcaseEl.addEventListener('click', (e) => {
                    if (e.target.classList && e.target.classList.contains('info-icon')) return;
                    openPrizeModal(prize);
                });
                showcaseEl.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openPrizeModal(prize);
                    }
                });
            }

            podiumContainer.appendChild(placeDiv);
        });
    }

    // --- 8. LISTE DU CLASSEMENT & BARRE DE RECHERCHE ---
    function renderFilteredLeaderboard() {
        leaderboardList.innerHTML = '';
        const query = (searchInput ? searchInput.value : '').trim().toLowerCase();

        if (clearSearchBtn) {
            clearSearchBtn.classList.toggle('hidden', query.length === 0);
        }

        if (allParticipants.length === 0) {
            if (emptySearchState) {
                emptySearchState.innerHTML = '<p>🎄 Aucune commande enregistrée pour le moment — soyez la première équipe à commander des MicuiCS pour prendre la tête du podium ! 🍫🎅</p>';
                emptySearchState.classList.remove('hidden');
            }
            return;
        }

        const topScore = allParticipants[0].score || 1;

        // Si une recherche est active, chercher parmi toutes les équipes (y compris le top 3)
        // Sinon, afficher la suite du classement à partir de la 4e place (ou un message si <= 3 équipes)
        const baseList = query.length > 0
            ? allParticipants.map((p, idx) => ({ ...p, rank: idx + 1 }))
            : allParticipants.slice(3).map((p, idx) => ({ ...p, rank: idx + 4 }));

        const filtered = query.length > 0
            ? baseList.filter(p => p.name.toLowerCase().includes(query))
            : baseList;

        if (emptySearchState) {
            if (query.length > 0 && filtered.length === 0) {
                emptySearchState.innerHTML = '<p>🎄 Aucune équipe trouvée pour cette recherche.</p>';
                emptySearchState.classList.remove('hidden');
            } else if (query.length === 0 && allParticipants.length <= 3) {
                emptySearchState.innerHTML = '<p>✨ Toutes les équipes actuellement en lice sont sur le podium ci-dessus !</p>';
                emptySearchState.classList.remove('hidden');
            } else {
                emptySearchState.classList.add('hidden');
            }
        }

        filtered.forEach((participant, index) => {
            const listItem = document.createElement('li');
            if (participant.rank <= 3) {
                listItem.classList.add('top-three-row');
            }
            listItem.style.animationDelay = `${Math.min(index * 0.035, 0.6)}s`;

            const percentage = Math.max(6, Math.round((participant.score / topScore) * 100));
            const rankMedal = participant.rank === 1 ? '🥇 ' : participant.rank === 2 ? '🥈 ' : participant.rank === 3 ? '🥉 ' : '';

            listItem.innerHTML = `
                <span class="rank">${rankMedal}#${participant.rank}</span>
                <div class="team-info-cell">
                    <span class="name">${escapeHtml(participant.name)}</span>
                    <div class="score-bar-track" aria-hidden="true">
                        <div class="score-bar-fill" style="width: ${percentage}%"></div>
                    </div>
                </div>
                <span class="score-badge">${participant.score} 🍫</span>
            `;
            leaderboardList.appendChild(listItem);
        });
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    if (searchInput) {
        searchInput.addEventListener('input', renderFilteredLeaderboard);
    }

    if (clearSearchBtn && searchInput) {
        clearSearchBtn.addEventListener('click', () => {
            searchInput.value = '';
            renderFilteredLeaderboard();
            searchInput.focus();
        });
    }

    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            fetchDataAndBuildLeaderboard();
        });
    }

    // --- 9. GESTION DES TOOLTIPS D'INFORMATION ---
    document.addEventListener('click', (e) => {
        const target = e.target;

        if (target.classList && target.classList.contains('info-icon')) {
            e.stopPropagation();
            const tooltip = target.nextElementSibling;
            if (!tooltip) return;
            const isShown = tooltip.classList.contains('show');

            document.querySelectorAll('.info-tooltip.show').forEach(t => {
                t.classList.remove('show');
                const btn = t.previousElementSibling;
                if (btn) btn.setAttribute('aria-expanded', 'false');
            });

            if (!isShown) {
                tooltip.classList.add('show');
                target.setAttribute('aria-expanded', 'true');
            }
            return;
        }

        if (!target.classList || !target.classList.contains('info-tooltip')) {
            document.querySelectorAll('.info-tooltip.show').forEach(t => {
                t.classList.remove('show');
                const btn = t.previousElementSibling;
                if (btn) btn.setAttribute('aria-expanded', 'false');
            });
        }
    });

    // Lancement initial + actualisation toutes les 60 secondes
    fetchDataAndBuildLeaderboard();
    setInterval(fetchDataAndBuildLeaderboard, CONFIG.refreshIntervalMs);
});
