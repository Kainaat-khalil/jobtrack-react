// Port of app/Services/ResumeGenerationService.php
// Generates a structured resume JSON via OpenAI given a profile + job context,
// then renders to PDF via pdfkit. DOCX generation is left as a TODO (use `docx` lib).

import axios from 'axios';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { config } from '../config.js';

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'server', 'uploads');
fs.mkdirSync(path.join(UPLOAD_DIR, 'resumes'), { recursive: true });

export async function generateResumeJson({ profile, jobDescription, jobTitle, companyName }) {
  if (!config.openai.apiKey) {
    return {
      stub: true,
      data: {
        full_name: profile?.fullName || profile?.name || 'Candidate',
        headline: profile?.headline || jobTitle || '',
        summary: profile?.summary || `Tailored summary for ${jobTitle || 'the role'} at ${companyName || ''}.`,
        skills: profile?.skills || [],
        experience: profile?.experience || [],
        education: profile?.education || [],
      },
    };
  }
  const { data } = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model: config.openai.model,
      response_format: { type: 'json_object' },
      temperature: 0.3,
      messages: [
        {
          role: 'system',
          content:
            'Generate a structured resume tailored to a job. Reply with strict JSON: {"full_name":"","headline":"","summary":"","skills":[],"experience":[{"title":"","company":"","start":"","end":"","bullets":[]}],"education":[{"degree":"","school":"","year":""}]}.',
        },
        {
          role: 'user',
          content: `PROFILE:\n${JSON.stringify(profile)}\n\nJOB:\n${jobTitle} at ${companyName}\n${jobDescription || ''}`,
        },
      ],
    },
    {
      headers: { Authorization: `Bearer ${config.openai.apiKey}`, 'Content-Type': 'application/json' },
      timeout: 180_000,
    }
  );
  return { stub: false, data: JSON.parse(data.choices[0].message.content) };
}

export function renderResumePdf(resume, outPath) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const stream = fs.createWriteStream(outPath);
    doc.pipe(stream);

    doc.fontSize(22).text(resume.full_name || '', { align: 'left' });
    if (resume.headline) doc.fontSize(12).fillColor('#555').text(resume.headline);
    doc.moveDown();
    if (resume.summary) {
      doc.fillColor('#000').fontSize(11).text(resume.summary);
      doc.moveDown();
    }
    if (resume.skills?.length) {
      doc.fontSize(13).text('Skills');
      doc.fontSize(10).text((resume.skills || []).join(' · '));
      doc.moveDown();
    }
    if (resume.experience?.length) {
      doc.fontSize(13).text('Experience');
      for (const job of resume.experience) {
        doc.fontSize(11).text(`${job.title || ''} — ${job.company || ''}`);
        doc.fontSize(9).fillColor('#666').text(`${job.start || ''} – ${job.end || ''}`);
        doc.fillColor('#000');
        for (const b of job.bullets || []) doc.fontSize(10).text(`• ${b}`);
        doc.moveDown(0.5);
      }
    }
    if (resume.education?.length) {
      doc.fontSize(13).text('Education');
      for (const ed of resume.education) {
        doc.fontSize(10).text(`${ed.degree || ''}, ${ed.school || ''} (${ed.year || ''})`);
      }
    }
    doc.end();
    stream.on('finish', () => resolve(outPath));
    stream.on('error', reject);
  });
}

export function resumeOutputPath(generationId) {
  return path.join(UPLOAD_DIR, 'resumes', `resume_${generationId}_${Date.now()}.pdf`);
}
