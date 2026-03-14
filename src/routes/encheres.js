const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");

const usersFilePath = path.join(__dirname, "../data/users.json");
const encheresFilePath = path.join(__dirname, "../data/encheres.json");
const cardsFilePath = path.join(__dirname, "../data/cards.json");

// GET /bid - Récupère toutes les enchères
router.get("/", (req, res) => {
    if (!req.query.token) {
        return res.status(400).json({ message: "Erreur : Token manquant" });
    }

    const users = JSON.parse(fs.readFileSync(usersFilePath, "utf-8"));
    const user = users.find(u => u.token === req.query.token);
    if (!user) {
        return res.status(401).json({ message: "Erreur : Token invalide" });
    }

    const encheres = JSON.parse(fs.readFileSync(encheresFilePath, "utf-8"));
    res.json({ message: "Voici les enchères", data: encheres });
});

// GET /bid/:id - Récupère une enchère par son id
router.get("/:id", (req, res) => {
    if (!req.query.token) {
        return res.status(400).json({ message: "Erreur : Token manquant" });
    }

    const users = JSON.parse(fs.readFileSync(usersFilePath, "utf-8"));
    const user = users.find(u => u.token === req.query.token);
    if (!user) {
        return res.status(401).json({ message: "Erreur : Token invalide" });
    }

    const encheres = JSON.parse(fs.readFileSync(encheresFilePath, "utf-8"));
    const enchere = encheres.find(e => e.id === parseInt(req.params.id));
    if (!enchere) {
        return res.status(404).json({ message: "Erreur : Enchère introuvable" });
    }

    res.json({ message: "OK", data: enchere });
});

// POST /bid - Créer une enchère
router.post("/", (req, res) => {
    if (!req.body || !req.body.token) {
        return res.status(400).json({ message: "Erreur : Token manquant" });
    }
    if (!req.body.card_id) {
        return res.status(400).json({ message: "Erreur : ID de carte manquant" });
    }

    const users = JSON.parse(fs.readFileSync(usersFilePath, "utf-8"));
    const userIndex = users.findIndex(u => u.token === req.body.token);
    if (userIndex === -1) {
        return res.status(401).json({ message: "Erreur : Token invalide" });
    }

    const cardId = parseInt(req.body.card_id);
    const cardInCollection = users[userIndex].collection.find(c => c.id === cardId);

    if (!cardInCollection || cardInCollection.nb <= 0) {
        return res.status(400).json({ message: "Erreur : Vous ne possédez pas cette carte" });
    }

    // Retirer la carte de la collection du vendeur
    cardInCollection.nb -= 1;
    if (cardInCollection.nb === 0) {
        users[userIndex].collection = users[userIndex].collection.filter(c => c.id !== cardId);
    }

    const encheres = JSON.parse(fs.readFileSync(encheresFilePath, "utf-8"));

    // Durée de l'enchère : 10 minutes
    const endDate = new Date();
    endDate.setMinutes(endDate.getMinutes() + 10);

    const newEnchere = {
        id: encheres.length > 0 ? Math.max(...encheres.map(e => e.id)) + 1 : 1,
        card_id: cardId,
        seller_id: users[userIndex].id,
        end_date: endDate.toISOString(),
        bidder_id: null,
        bid: 0
    };

    encheres.push(newEnchere);

    fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));
    fs.writeFileSync(encheresFilePath, JSON.stringify(encheres, null, 2));

    res.json({ message: "Enchère créée avec succès", data: newEnchere });
});

// PUT /bid - Placer une enchère
router.put("/", (req, res) => {
    if (!req.body || !req.body.token) {
        return res.status(400).json({ message: "Erreur : Token manquant" });
    }
    if (!req.body.enchere_id) {
        return res.status(400).json({ message: "Erreur : ID de l'enchère manquant" });
    }
    if (!req.body.montant) {
        return res.status(400).json({ message: "Erreur : Montant manquant" });
    }

    const montant = parseInt(req.body.montant);
    if (isNaN(montant) || montant <= 0) {
        return res.status(400).json({ message: "Erreur : Montant invalide" });
    }

    const users = JSON.parse(fs.readFileSync(usersFilePath, "utf-8"));
    const userIndex = users.findIndex(u => u.token === req.body.token);
    if (userIndex === -1) {
        return res.status(401).json({ message: "Erreur : Token invalide" });
    }

    const encheres = JSON.parse(fs.readFileSync(encheresFilePath, "utf-8"));
    const enchereIndex = encheres.findIndex(e => e.id === parseInt(req.body.enchere_id));
    if (enchereIndex === -1) {
        return res.status(404).json({ message: "Erreur : Enchère introuvable" });
    }

    const enchere = encheres[enchereIndex];

    // Vérifier que l'enchère n'est pas terminée
    if (new Date(enchere.end_date) < new Date()) {
        return res.status(400).json({ message: "Erreur : L'enchère est terminée" });
    }

    // Le vendeur ne peut pas enchérir sur sa propre enchère
    if (enchere.seller_id === users[userIndex].id) {
        return res.status(403).json({ message: "Erreur : Vous ne pouvez pas enchérir sur votre propre enchère" });
    }

    // Le montant doit être supérieur à l'enchère actuelle
    if (montant <= enchere.bid) {
        return res.status(400).json({ message: "Erreur : Le montant doit être supérieur à l'enchère actuelle" });
    }

    // Vérifier que l'utilisateur a assez de monnaie
    const userCurrency = users[userIndex].currency || 0;
    if (userCurrency < montant) {
        return res.status(400).json({ message: "Erreur : Monnaie insuffisante" });
    }

    // Rembourser le précédent enchérisseur
    if (enchere.bidder_id !== null) {
        const prevBidderIndex = users.findIndex(u => u.id === enchere.bidder_id);
        if (prevBidderIndex !== -1) {
            users[prevBidderIndex].currency = (users[prevBidderIndex].currency || 0) + enchere.bid;
        }
    }

    // Débiter le nouvel enchérisseur
    users[userIndex].currency -= montant;

    // Mettre à jour l'enchère
    encheres[enchereIndex].bidder_id = users[userIndex].id;
    encheres[enchereIndex].bid = montant;

    fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));
    fs.writeFileSync(encheresFilePath, JSON.stringify(encheres, null, 2));

    res.json({ message: "Enchère placée avec succès", data: encheres[enchereIndex] });
});

// DELETE /bid - Clôturer une enchère
router.delete("/", (req, res) => {
    if (!req.body || !req.body.token) {
        return res.status(400).json({ message: "Erreur : Token manquant" });
    }
    if (!req.body.enchere_id) {
        return res.status(400).json({ message: "Erreur : ID de l'enchère manquant" });
    }

    const users = JSON.parse(fs.readFileSync(usersFilePath, "utf-8"));
    const userIndex = users.findIndex(u => u.token === req.body.token);
    if (userIndex === -1) {
        return res.status(401).json({ message: "Erreur : Token invalide" });
    }

    const encheres = JSON.parse(fs.readFileSync(encheresFilePath, "utf-8"));
    const enchereIndex = encheres.findIndex(e => e.id === parseInt(req.body.enchere_id));
    if (enchereIndex === -1) {
        return res.status(404).json({ message: "Erreur : Enchère introuvable" });
    }

    const enchere = encheres[enchereIndex];

    // Vérifier que l'enchère est terminée
    if (new Date(enchere.end_date) > new Date()) {
        return res.status(400).json({ message: "Erreur : L'enchère n'est pas encore terminée" });
    }

    // Seul le vendeur ou l'acheteur peut clôturer
    if (enchere.seller_id !== users[userIndex].id && enchere.bidder_id !== users[userIndex].id) {
        return res.status(403).json({ message: "Erreur : Seul le vendeur ou l'acheteur peut clôturer l'enchère" });
    }

    if (enchere.bidder_id !== null) {
        // Il y a un gagnant : le vendeur reçoit la monnaie, l'acheteur reçoit la carte
        const sellerIndex = users.findIndex(u => u.id === enchere.seller_id);
        const buyerIndex = users.findIndex(u => u.id === enchere.bidder_id);

        if (sellerIndex !== -1) {
            users[sellerIndex].currency = (users[sellerIndex].currency || 0) + enchere.bid;
        }

        if (buyerIndex !== -1) {
            const cardInCollection = users[buyerIndex].collection.find(c => c.id === enchere.card_id);
            if (cardInCollection) {
                cardInCollection.nb += 1;
            } else {
                users[buyerIndex].collection.push({ id: enchere.card_id, nb: 1 });
            }
        }
    } else {
        // Pas d'enchérisseur : la carte est rendue au vendeur
        const sellerIndex = users.findIndex(u => u.id === enchere.seller_id);
        if (sellerIndex !== -1) {
            const cardInCollection = users[sellerIndex].collection.find(c => c.id === enchere.card_id);
            if (cardInCollection) {
                cardInCollection.nb += 1;
            } else {
                users[sellerIndex].collection.push({ id: enchere.card_id, nb: 1 });
            }
        }
    }

    // Supprimer l'enchère
    encheres.splice(enchereIndex, 1);

    fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));
    fs.writeFileSync(encheresFilePath, JSON.stringify(encheres, null, 2));

    res.json({ message: "Enchère clôturée avec succès" });
});

module.exports = router;
