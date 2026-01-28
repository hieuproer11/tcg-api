const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");
const cardsFilePath = path.join(__dirname, "../data/cards.json");
const usersFilePath = path.join(__dirname, "../data/users.json");
const jwt = require("jsonwebtoken");

router.get("/", (req, res) => {
    const cards = JSON.parse(fs.readFileSync(cardsFilePath, "utf-8"));
    res.json(
        {
            message: "Voici les cartes",
            data: cards
        }
    );
});

function OpenBooster(req, res) {
    if (!req.body || !req.body.token) {
        res.status(400).json({ "message": "Erreur : Token manquant" });
        return;
    }

    let userToken = req.body.token;
    const cards = JSON.parse(fs.readFileSync(cardsFilePath, "utf-8"));
    const users = JSON.parse(fs.readFileSync(usersFilePath, "utf-8"));
    const userIndex = users.findIndex(u => u.token === userToken);

    if (userIndex === -1) {
        res.status(404).json({ "message": "Erreur : Token invalide" });
        return;
    }

    // Vérifier le délai depuis le dernier booster ouvert
    if (users[userIndex].lastBoosterOpened) {
        const lastBoosterOpened = new Date(users[userIndex].lastBoosterOpened);
        const currentDate = new Date();
        const timeDiff = currentDate.getTime() - lastBoosterOpened.getTime();
        if (timeDiff < 5 * 1000) {
            res.status(400).json({ "message": "Erreur : Booster déjà ouvert il y a moins de 5 seconds" });
            return;
        }
    }


    // Tirer aléatoirement 5 cartes
    const boosterCards = [];
    for (let i = 0; i < 5; i++) {
        const randomIndex = Math.floor(Math.random() * cards.length);
        boosterCards.push(cards[randomIndex]);
        const lastCardIndex = users[userIndex].collection.findIndex(c => c.id === cards[randomIndex].id);
        if (lastCardIndex !== -1) {
            users[userIndex].collection[lastCardIndex].nb++;
        } else {
            users[userIndex].collection.push({ id: cards[randomIndex].id, nb: 1 });
        }

    }
    users[userIndex].lastBoosterOpened = new Date().toISOString();

    // Sauvegarder les modifications
    fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));
    res.status(200).json({
        "message": "Booster ouvert avec succès",
        "data": boosterCards
    });

}

function CountMoney(req, res) {
    if (!req.body || !req.body.token) {
        res.status(400).json({ "message": "Erreur : Token manquant" });
        return;
    }

    if (!req.body.id) {
        res.status(400).json({ "message": "Erreur : ID de carte manquant" });
        return;
    }

    let userToken = req.body.token;
    let idCard = parseInt(req.body.id);
    const cards = JSON.parse(fs.readFileSync(cardsFilePath, "utf-8"));
    const users = JSON.parse(fs.readFileSync(usersFilePath, "utf-8"));

    const userIndex = users.findIndex(u => u.token === userToken);
    if (userIndex === -1) {
        res.status(404).json({ "message": "Erreur : Token invalide" });
        return;
    }
    const cardIndex = users[userIndex].collection.findIndex(c => c.id === idCard);
    if (cardIndex === -1) {
        res.status(404).json({ "message": "Erreur : Utilisateur a aucune carte de ce type" });
        return;
    }

    const card = users[userIndex].collection[cardIndex];
    if (card.nb === 1) {
        res.status(400).json({ "message": "Erreur : L'utilisateur ne peut pas vendre sa dernière carte de ce type" });
        return;
    }

    const cardData = cards.find(c => c.id === idCard);
    const rarityValue = cardData.rarity === "common" ? 1 : cardData.rarity === "rare" ? 5 : 10;
    card.nb -= 1;
    users[userIndex].currency += rarityValue;
    fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));
    res.status(200).json({ "message": "Vente réussie" });

}

router.put("/booster", OpenBooster);
router.post("/couvert", CountMoney);

module.exports = router;