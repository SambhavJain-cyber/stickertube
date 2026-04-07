const express = require('express');
const app = express();
const categoryRoutes = require('./routes/categoryRoutes.js');
app.use('/api/categories', categoryRoutes);
app.listen(5005, () => {
    console.log('Listening on 5005');
});
