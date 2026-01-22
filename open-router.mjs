// import { OpenRouter } from '@openrouter/sdk';
// const openRouter = new OpenRouter({
//   apiKey: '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'
// });
const rawtext = `   name: 'Haseeb Saeed',
  email: 'honeyjutt697@gmail.com',
  phone: '+971 50 611 3024',
  skills: [
    'Garment construction &fitting',
    'Pattern making (manual &digital)',
    'Fabric knowledge &testing',
    'Technical pack',
    'Pattern grading &size specification',
    'Quality control & production follow-up',
    'Retail & Store Management',
    'Customer service & sales',
    'Visual merchandising & display setup',
    'Inventory management &stock control',
    'Cash handling & POS system',
    'Team supervision & shift coordinator',
    'Sales performance analysis',
    'Conflict resolution & complaint handling',
    'Marketing & Communication',
    'Student counseling & outreach',
    'Event coordination (seminar, workshops)',
    'Relationship building with institutions',
    'Presentation & public speaking',
    'Marketing campaign support',
    'CRM & Lead management',
    'Strong interpersonal & communication skills',
    'Multitasking & time management',
    'Problem -solving & decision -making',
    'Team collaboration & leadership'
  ],
  experience: [
    {
      company: 'Raaqia Ishrat Restaurant',
      role: 'Delivery Driver',
      duration: '01/2025 - Current'
    },
    {
      company: 'Raaiqa Ishrat Restaurant',
      role: 'Cashier Team Lead',
      duration: '07/2024 - 12/2024'
    },
    {
      company: 'Creation Design',
      role: 'Garment Technologist',
      duration: '2021 - 11/2024'
    },
    {
      company: 'Creation Design',
      role: 'Fashion Pattern Maker',
      duration: '2021 - 11/2024'
    },
    {
      company: 'Raaqia Ishrat Restaurant',
      role: 'Restaurant Waiter',
      duration: '01/2024 - 07/2024'
    },
    { company: 'Ethnic', role: 'Cashier', duration: '2020 - 2022' },
    {
      company: 'Ethnic',
      role: 'Retail Associate',
      duration: '2019 - 2020'
    },
    {
      company: 'Last Look Garment',
      role: 'Retail Associate',
      duration: '2018 - 2019'
    }
  ],
  education: [
    {
      institution: 'GOVT. ISLAMIA HIGH SCHOOL, MULTAN ROAD, LAHORE - LAHORE',
      degree: 'Matriculation',
      year: '01/2013',
      gpa: '599/1050'
    }
  ],
  projects: [],
  certifications: []
}


`;
// const completion = await openRouter.chat.send({
//   model: 'deepseek/deepseek-r1-0528:free',
//   messages: [
//     {
//       role: 'user',
//       content:`You are a resume parser.

// Extract the following fields from the resume text.
// Return ONLY valid JSON. No explanations.

// Fields:
// - name
// - email
// - phone
// - skills (array)
// - experience (array of objects with company, role, duration)
// - education (array)
// - projects (array)
// - certifications (array)

// Resume Text:
// """
// ${ rawtext}
// """
// `}],
//   stream: false,
// });
// console.log("res", completion)
// console.log(completion.choices[0].message);

import ollama from 'ollama';

async function run() {
  const response = await ollama.chat({
    model: 'llama3.2:3b',
    messages: [
      {
        role: 'user',
        content: `You are a resume analyzer.
      Your analysis must know that 
    Any kind of job can occur the summary job skils everyhting should be according the content of the resume donot assume.
     Analyze the provided parsed resume text and generate a detailed evaluation report with visual indicators for each section. 
 AI Summary: breirf summary of 2 to 3 lines
Strengths & Weaknesses:
Keyword Analysis:Formatting & Content:ATS Compatibility Score:
Grammar and Spelling Check:Detect grammar and spelling errors.
List errors with suggested corrections.              
 Skill Gap Analysis:
Learning Roadmap:
"""
${rawtext}
"""
`,
      },
    ],
    stream: false,
  });

  console.log(response.message.content);
}

run();
