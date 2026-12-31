// Everything the site says about you lives here, taken from public/Priyanshu_Resume.pdf.

export const links = {
  email: 'priyanshumalviya64@gmail.com',
  linkedin: 'https://www.linkedin.com/in/priyanshu-malviya/',
  github: 'https://github.com/malviyapriyanshu',
  leetcode: 'https://leetcode.com/u/Let_MeCODE/',
  packetdrop: 'https://github.com/malviyapriyanshu/PacketDrop',
  chapter: 'https://github.com/malviyapriyanshu/chapter-android',
  resume: `${import.meta.env.BASE_URL}Priyanshu_Resume.pdf`,
}

export const receipt = [
  {
    item: 'Batch throughput',
    price: '10–15×',
    note: 'Optimized a Spring Batch anonymization backend with in-memory hash resolution, parallel column processing and batched persistence. Another 30% job throughput on high-volume datasets.',
  },
  {
    item: 'CVEs removed',
    price: '~90%',
    note: 'Contributed to a Spring Boot 3.x to 4.1.3 migration across 10 of 18 microservices.',
  },
  {
    item: 'Deploy + startup',
    price: '~25 min',
    note: 'Was 30–40 minutes. Removed duplicate JARs and redundant database calls at Tomcat startup.',
  },
  {
    item: 'Self-checkout, explosives',
    price: '1 flow',
    note: 'Built the end-to-end workflow for regulated explosive products, on top of the store’s existing self-checkout.',
  },
  {
    item: 'Receipt languages',
    price: '9',
    note: 'Every receipt type, including gift card and tax receipts.',
  },
  {
    item: 'Customer VAT',
    price: 'incl.',
    note: 'VAT processing in PostgreSQL, integrated into the sales flow.',
  },
  {
    item: 'Daily Excel slog',
    price: '−1–2 hr',
    note: 'Automated a daily reconciliation in C#/.NET, with reports and stakeholder emails sent for you.',
  },
  {
    item: 'Legacy tagging app',
    price: 'rebuilt',
    note: 'Refactored into a modular, SOLID-compliant architecture.',
  },
]

export type Group = 'Languages' | 'Backend' | 'Frontend & mobile' | 'Data' | 'Tools & AI'

export const skills: Record<Group, string[]> = {
  Languages: ['Java', 'TypeScript', 'JavaScript', 'SQL'],
  Backend: ['Spring Boot', 'Spring Batch', 'Spring Security', 'Flask', 'Microservices', 'REST APIs', 'WebSockets', 'RabbitMQ'],
  'Frontend & mobile': ['React.js', 'Redux', 'HTML5', 'CSS3'],
  Data: ['PostgreSQL', 'MS SQL Server', 'Redis'],
  'Tools & AI': ['Git', 'C#/.NET', 'RAG', 'LLMs', 'Clean Architecture', 'Root Cause Analysis'],
}

export const cards = [
  { q: 'What does Priyanshu do all day?', a: 'Backend and full-stack engineering at Tata Consultancy Services in Kolkata, since July 2024.' },
  { q: 'How many people use the platforms?', a: 'Up to about 100,000 a day.' },
  { q: 'How many shipped bug fixes came back?', a: 'Zero. 50+ production defects resolved, none reopened.' },
  { q: 'What was the degree in?', a: 'Electronics & Communication, at BIT Sindri. B.Tech, 2020 to 2024, CGPA 8.07 / 10.' },
]
