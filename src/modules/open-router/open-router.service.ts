import { Injectable } from '@nestjs/common';
import { jsonrepair } from 'jsonrepair';
import ollama from 'ollama';

@Injectable()
export class OpenRouterService {
  async parseResume(rawtext: string) {
    console.log('Inside parse resume');

    const response = await ollama.chat({
      model: 'llama3.2:3b',
      messages: [
        {
          role: 'user',
          content: `You are a resume parser.
  
  Extract the following fields from the resume text.
  Return ONLY valid JSON. No explanations.
  
  Fields:
  - name
  - email
  - phone
  - skills (array)
  - experience (array of objects with company, role, duration)
  - education (array)
  - projects (array)
  - certifications (array)
  
  Resume Text:
  """
  ${rawtext}
  """
  `,
        },
      ],
      stream: false,
    });
    console.log('raw response:', response.message.content);

    return jsonrepair(response.message.content);
  }

  async analyzeResume(text: any) {
    console.log('Inside resume analyzers');
    console.log('text', text);

    const response = await ollama.chat({
      model: 'llama3.2:3b',
      messages: [
        {
          role: 'user',
          content: `You are a resume analyzer.Give json respone only 
    Your analysis must know that 
    Any kind of job can occur the summary job skils everyhting should be according the content of the resume donot assume.
     Analyze the provided parsed resume text and generate a detailed evaluation report . 
 AI Summary: breirf summary of 2 to 3 lines
Strengths & Weaknesses:
Keyword Analysis:
Formatting & Content:
ATS Compatibility Score out of 100:
Grammar and Spelling Check:
Detect grammar and spelling errors.
List errors with suggested corrections.              
 Skill Gap Analysis:
Learning Roadmap:
"""
${text}
"""
`,
        },
      ],
      stream: false,
    });
    console.log('Analysis response:', response.message.content);

    return jsonrepair(response.message.content);
  }
}
