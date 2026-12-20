
const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const PROFILE_SUMMARY = `
Name: Kshitij Sharma
Title: Java Full Stack Developer
Email: kshitijsharma856@gmail.com | Phone: +91-8652187950 | Location: Mumbai, India
LinkedIn: linkedin.com/in/kshitij-sharma19 | GitHub: github.com/Kshitij-Sharma-19

Skills: Java, Spring Boot, Spring Cloud, Microservices, Angular, React.js, Redux, MySQL, Oracle, PostgreSQL,
MongoDB, Apache Kafka, Docker, Kubernetes, AWS, JWT, Spring Security, Hibernate/JPA, OpenFeign, Resilience4j

Experience:
- Software Engineer at Capgemini (Jul 2025–Present): Angular Case Manager for Nordic financial platform,
  Spring Boot microservices, Splunk monitoring, Docker/Kubernetes deployments.
- SDE Intern at Capgemini (Feb–Jul 2025): Full-stack Java + React development, Eureka, API Gateway, JWT.

Education: B.E. E&CS, Thakur College of Engineering & Technology, Mumbai (CGPA: 9.27, 2021–2025)

Projects: Movie Booking System (Spring Boot microservices + React + Stripe + AWS),
Khoj AI (Python NLP course finder), KMart+ (React + Redux + Firebase e-commerce)

Certifications: AWS Certified Cloud Practitioner (CLF-C02), 5-star Java on HackerRank, 250+ DSA problems
`;

router.post('/', async (req, res) => {
  const { jobTitle, company, jobDescription, profileSummary } = req.body;

  if (!jobTitle || !company) {
    return res.status(400).json({
      error: 'jobTitle and company are required'
    });
  }

  // Use frontend profile if provided; otherwise use default.
  const candidateProfile =
    typeof profileSummary === 'string' && profileSummary.trim()
      ? profileSummary.trim()
      : PROFILE_SUMMARY.trim();

  const prompt = `Write a professional, concise cover letter (max 250 words) for the following job.

Candidate profile:
${candidateProfile}

Job Title: ${jobTitle}
Company: ${company}
Job Description: ${jobDescription || 'Not provided'}

Formatting rules:
- Write in first person and be specific about matching skills.
- End with a call to action and sign off with the candidate's name in bold (**Kshitij Sharma**) and contact details.
- Use **bold** for key section labels and important highlights.
- Do NOT wrap the cover letter in quotation marks and avoid using double quotes anywhere.`;

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: 'gemini-3.8-flash'
    });

    const result = await model.generateContent(prompt);

    const letter = result.response
      .text()
      .replace(/["“”]/g, '')
      .trim();

    res.json({ coverLetter: letter });
  } catch (err) {
    res.status(500).json({
      error: err.message || 'Failed to generate cover letter'
    });
  }
});

module.exports = router;
