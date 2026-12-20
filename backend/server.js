require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors({
  origin: [
    'http://localhost:3000',
    process.env.FRONTEND_URL || '',
  ].filter(Boolean),
  credentials: true,
}));
app.use(express.json());

const jobsRouter = require('./routes/jobs');
app.use('/api/cover-letter', require('./routes/coverLetter'));
app.use('/api/applications', require('./routes/applications'));
app.use('/api/jobs', jobsRouter);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
