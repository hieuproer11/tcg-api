const express = require("express");
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.use('/api/home', require('./routes/home'));

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
app.use(express.urlencoded({ extended: true }));