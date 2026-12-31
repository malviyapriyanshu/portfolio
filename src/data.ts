// Everything the site says about you lives here, taken from public/Priyanshu_Resume.pdf.
// All three designs read from this file.

export const links = {
  email: 'priyanshumalviya64@gmail.com',
  linkedin: 'https://www.linkedin.com/in/priyanshu-malviya/',
  github: 'https://github.com/malviyapriyanshu',
  leetcode: 'https://leetcode.com/u/Let_MeCODE/',
  packetdrop: 'https://github.com/malviyapriyanshu/PacketDrop',
  chapter: 'https://github.com/malviyapriyanshu/chapter-android',
  resume: `${import.meta.env.BASE_URL}Priyanshu_Resume.pdf`,
}

export const social = [
  { name: 'GitHub', href: links.github },
  { name: 'LinkedIn', href: links.linkedin },
  { name: 'LeetCode', href: links.leetcode },
  { name: 'Resume', href: links.resume },
]

export const intro =
  'Software engineer in Kolkata. I build Java and Spring Boot backends, and the React in front of them, for platforms with up to ~100,000 daily users.'

export const work = [
  { title: 'Batch processing', figure: '10–15×', note: 'Sped up a Spring Batch anonymization backend with in-memory hash resolution, parallel column processing and batched persistence. High-volume datasets gained another 30% job throughput.' },
  { title: 'Spring Boot upgrade', figure: '~90%', note: 'fewer known CVEs, from helping move 10 of 18 microservices from Spring Boot 3.x to 4.1.3.' },
  { title: 'Startup time', figure: '~25 min', note: 'to deploy and start, down from 30–40. Removed duplicate JARs and redundant database calls at Tomcat startup.' },
  { title: 'Self-checkout', figure: 'End to end', note: 'Built the checkout workflow for regulated explosive products, extending the store’s existing self-checkout.' },
  { title: 'Receipts', figure: '9 languages', note: 'across every receipt type, including gift card and tax receipts.' },
  { title: 'Customer VAT', figure: 'PostgreSQL', note: 'VAT processing built in the database and integrated into the sales flow.' },
  { title: 'Production fixes', figure: '50+', note: 'defects resolved through root cause analysis on logs and Docker containers. None were reopened.' },
  { title: 'Automation', figure: '1–2 hr a day', note: 'of manual Excel reconciliation replaced with a C#/.NET workflow that also reports and emails stakeholders.' },
]

export const projects = {
  packetdrop: {
    name: 'PacketDrop',
    lede: 'Send files of up to 10 GB between your own devices over Wi-Fi, with no cloud involved.',
    body: 'Files stream in chunks through Spring Boot while progress arrives live over WebSockets. SHA-256 confirms that what landed is what left. Devices find each other with mDNS or a QR code, across Mac, Android and iPhone.',
    proof: 'A 3 GB upload took 10–15 seconds in testing.',
    stack: ['Spring Boot', 'React', 'TypeScript', 'WebSockets', 'mDNS'],
    href: links.packetdrop,
  },
  chapter: {
    name: 'Chapter',
    lede: 'An Android reader that helps you remember what you read, and works offline.',
    body: 'It imports EPUB, TXT and PDF, makes spaced-repetition flashcards, searches your books by meaning with on-device RAG, and has a Socratic tutor.',
    proof: 'Shaped by feedback from 5 active testers.',
    stack: ['Kotlin', 'Jetpack Compose', 'On-device RAG'],
    href: links.chapter,
  },
}

export const groups = ['Languages', 'Backend', 'Frontend', 'Data', 'Tools & AI'] as const
export type Group = (typeof groups)[number]

export const skills: Record<Group, string[]> = {
  Languages: ['Java', 'TypeScript', 'JavaScript', 'SQL'],
  Backend: ['Spring Boot', 'Spring Batch', 'Spring Security', 'Flask', 'Microservices', 'REST APIs', 'WebSockets', 'RabbitMQ'],
  Frontend: ['React.js', 'Redux', 'HTML5', 'CSS3'],
  Data: ['PostgreSQL', 'MS SQL Server', 'Redis'],
  'Tools & AI': ['Git', 'C#/.NET', 'RAG', 'LLMs', 'Clean Architecture', 'Root Cause Analysis'],
}

export const allSkills = groups.flatMap((group) => skills[group].map((name) => ({ name, group })))

/** Which skills the resume ties to which piece of work. */
export const usedIn: Record<string, string[]> = {
  TCS: ['Java', 'SQL', 'Spring Boot', 'Spring Batch', 'Microservices', 'React.js', 'PostgreSQL', 'C#/.NET', 'Root Cause Analysis'],
  PacketDrop: ['Spring Boot', 'React.js', 'TypeScript', 'WebSockets'],
  Chapter: ['RAG'],
}

export const leetcode = { solved: '575+', medium: 300, hard: 77, rating: '1,525', contests: '31+' }

export const education = {
  school: 'Birsa Institute of Technology Sindri',
  place: 'Dhanbad, Jharkhand',
  degree: 'B.Tech, Electronics & Communication',
  years: '2020–2024',
  cgpa: '8.07 / 10',
}
