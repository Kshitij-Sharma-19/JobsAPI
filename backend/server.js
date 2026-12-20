require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

app.use(
  cors({
    origin: [
      'http://localhost:3000',
      process.env.FRONTEND_URL, // e.g. https://kshitij-sharma-19.github.io
    ].filter(Boolean),
    credentials: true,
  })
);
app.use(express.json());

app.use('/api/applications', require('./routes/applications'));
app.use('/api/jobs', require('./routes/jobs'));
app.use('/api/cover-letter', require('./routes/coverLetter'));

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;