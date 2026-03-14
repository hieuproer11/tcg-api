const sequelize = require("sequelize");

var bdd = new sequelize("tcg-api","root", "", {
    host: "localhost",
    dialect: "mysql",
    operatorsAliases: false
});

const fs = require("fs");
const path = require("path");

const cardsFilePath = path.join(__dirname, "../data/cards.json");
const usersFilePath = path.join(__dirname, "../data/users.json");
const encheresFilePath = path.join(__dirname, "../data/encheres.json");

async function getCards() {
    const cards = JSON.parse(fs.readFileSync(cardsFilePath, "utf-8"));
    return cards;
}

async function getUsers() {
    const users = JSON.parse(fs.readFileSync(usersFilePath, "utf-8"));
    return users;
}

async function getEncheres() {
    const encheres = JSON.parse(fs.readFileSync(encheresFilePath, "utf-8"));
    return encheres;
}

async function getCardById(id) {
    const cards = await getCards();
    return cards.find(c => c.id === id);
}

async function getUserById(id) {
    const users = await getUsers();
    return users.find(u => u.id === id);
}

async function getUserByToken(token) {
    const users = await getUsers();
    return users.find(u => u.token === token);
}

async function getEnchereById(id) {
    const encheres = await getEncheres();
    return encheres.find(e => e.id === id);
}

async function getEnchereBySellerId(id) {
    const encheres = await getEncheres();
    return encheres.find(e => e.seller_id === id);
}

async function getEnchereByBuyerId(id) {
    const encheres = await getEncheres();
    return encheres.find(e => e.bidder_id === id);
}

async function getEncheresBySellerId(id) {
    const encheres = await getEncheres();
    return encheres.filter(e => e.seller_id === id);
}

async function getEncheresByBuyerId(id) {
    const encheres = await getEncheres();
    return encheres.filter(e => e.bidder_id === id);
}

module.exports = {
    getCards,
    getUsers,
    getEncheres,
    getCardById,
    getUserById,
    getUserByToken,
    getEnchereById,
    getEnchereBySellerId,
    getEnchereByBuyerId,
    getEncheresBySellerId,
    getEncheresByBuyerId
};