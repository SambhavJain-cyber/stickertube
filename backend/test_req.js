const fs = require('fs');
const path = require('path');
const express = require('express');

const tryRequire = (p) => {
  try {
    if (fs.existsSync(path.join(__dirname, p + '.js'))) {
      const mod = require(p);
      console.log('Successfully loaded:', p);
      return mod;
    }
  } catch (e) {
    console.error('Error requiring:', p, e);
  }
  console.warn(`Optional module not found: ${p}`);
  return null;
};

const cr = tryRequire('./routes/categoryRoutes');
console.log("CR is type:", typeof cr);

const app = express();
app.use('/api/categories', cr);
app.listen(5006, () => {
    console.log('Listening on 5006');
});
