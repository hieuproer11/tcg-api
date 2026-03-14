const express = require("express");
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/home', require('./routes/home'));
app.use('/api/users', require('./routes/users'));
app.use('/api/bid', require('./routes/encheres'));
app.use('/api/cards', require('./routes/cards'));

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});