const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");
const usersFilePath = path.join(__dirname, "../data/users.json");
const jwt = require("jsonwebtoken");
router.get("/", (req, res) => {
    const users = JSON.parse(fs.readFileSync(usersFilePath, "utf-8"));
    res.json(
        {
            message: "Voici les utilisateurs",
            data: users
        }
    );
});

function RegisterUser(req, res) {
    if (!req.body) {
        res.status(400).json({ "message": "Erreur : Aucune données" });
        return;
    }

    let username = req.body.username;
    let password = req.body.password;

    // Vérifier que username et password sont présents
    if (!username || !password) {
        res.status(400).json({ "message": "Erreur : Username ou mot de passe absent" });
        return;
    }

    const users = JSON.parse(fs.readFileSync(usersFilePath, "utf-8"));
    
    // Vérifier si l'utilisateur existe déjà
    if (users.find(u => u.username === username)) {
        res.status(409).json({ "message": "Erreur : Utilisateur déjà existant" });
        return;
    }

    const newUser = {
        id: users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1,
        username: username,
        password: password,
        token: "",
        collection: []
    };
    
    users.push(newUser);

    // Enregistrer la nouvelle liste dans le fichier
    fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));

    res.json({ "message": "OK" });
}

function Login(req, res) {
    if (!req.body) {
        res.status(400).json({ "message": "Erreur : Aucune données" });
        return;
    }
    
    let username = req.body.username;
    let password = req.body.password;
    
    // Vérifier que username et password sont présents
    if (!username || !password) {
        res.status(400).json({ "message": "Erreur : Username ou mot de passe absent" });
        return;
    }
    
    const users = JSON.parse(fs.readFileSync(usersFilePath, "utf-8"));
    const user = users.find(u => u.username === username && u.password === password);
    
    if (!user) {
        res.status(404).json({ "message": "Erreur : Utilisateur introuvable" });
        return;
    }

    const token = jwt.sign({ username: user.username }, "secret");
    user.token = token;
    fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));
    res.json({ "message": "OK" });
}

function GetUser(req, res) {
    if (!req.params.token) {
        res.status(400).json({ "message": "Token invalide" });
        return;
    }
    let userToken = req.params.token;
    const users = JSON.parse(fs.readFileSync(usersFilePath, "utf-8"));
    const user = users.find(u => u.token === userToken);
    if (!user) {
        res.status(404).json({ "message": "Erreur : Utilisateur non trouvé" });
        return;
    }
    res.json({ "message": "OK" , "data": user });
}

function UpdateUser(req, res) {
    if (!req.params.token) {
        res.status(400).json({ "message": "Token invalide" });
        return;
    }

    let userToken = req.params.token;
    const users = JSON.parse(fs.readFileSync(usersFilePath, "utf-8"));
    const userIndex = users.findIndex(u => u.token === userToken);

    if (userIndex === -1) {
        res.status(404).json({ "message": "Erreur : Utilisateur non trouvé" });
        return;
    }

    // Mettre à jour les champs fournis dans req.body
    users[userIndex] = { ...users[userIndex], ...req.body };
    fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));
    res.json({ "message": "OK", "data": users[userIndex] });

}

function QuitUser(req, res) {
    if (!req.params.token) {
        res.status(400).json({ "message": "Token invalide" });
        return;
    }
    let userToken = req.params.token;
    const users = JSON.parse(fs.readFileSync(usersFilePath, "utf-8"));
    const userIndex = users.findIndex(u => u.token === userToken);
    if (userIndex === -1) {
        res.status(404).json({ "message": "Erreur : Utilisateur non trouvé" });
        return;
    }

    // Supprimer le token de l'utilisateur (déconnexion)
    users[userIndex].token = "";
    fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));
    res.json({ "message": "Déconnexion réussie" });
}


router.get("/login", Login);
router.post("/register", RegisterUser);
router.get("/user/:token", GetUser);
router.post("/disconnect/:token", QuitUser);
router.patch("/user/:token", UpdateUser);

module.exports = router;