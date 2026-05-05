// Port of app/Services/JobAnalysisService.php
// Wraps OpenAI for job description fetch, match scoring, and CV tailoring.
// All methods degrade gracefully when OPENAI_API_KEY is missing — they return
// a safe stub so the app remains functional in dev/preview without an API key.

import axios from 'axios';
import { config } from '../config.js';

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';

async function chat(messages, { json = false } = {}) {
  if (!config.openai.apiKey) {
    return { stub: true, content: null };
  }
  const body = {
    model: config.openai.model,
    messages,
    temperature: 0.2,
  };
  if (json) body.response_format = { type: 'json_object' };

  const { data } = await axios.post(OPENAI_URL, body, {
    headers: {
      Authorization: `Bearer ${config.openai.apiKey}`,
      'Content-Type': 'application/json',
    },
    timeout: 120_000,
  });
  return { stub: false, content: data.choices?.[0]?.message?.content || '' };
}

export async function fetchJobDescription(jobUrl) {
  // Stub: real implementation would scrape the URL (Playwright/cheerio) and let AI clean it.
  // For now, return null — the controller falls back to user-supplied description.
  if (!jobUrl) return null;
  try {
    const res = await axios.get(jobUrl, { timeout: 15_000, validateStatus: () => true });
    if (res.status >= 400 || typeof res.data !== 'string') return null;
    // Strip tags, collapse whitespace, take a chunk for AI cleanup.
    const stripped = res.data.replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 8000);
    const r = await chat([
      { role: 'system', content: 'You are a job description extractor. Return ONLY the cleaned job description text — no commentary.' },
      { role: 'user', content: stripped },
    ]);
    return r.stub ? stripped : r.content;
  } catch {
    return null;
  }
}

export async function extractJobDetails(description) {
  const r = await chat([
    { role: 'system', content: 'Extract job_title, company_name, platform from a job description. Reply with strict JSON: {"job_title":"","company_name":"","platform":""}.' },
    { role: 'user', content: description },
  ], { json: true });
  if (r.stub) return { job_title: '', company_name: '', platform: '' };
  try { return JSON.parse(r.content); } catch { return { job_title: '', company_name: '', platform: '' }; }
}

export async function calculateMatchScore(job, cv) {
  const cvText = cv.cvFullText || cv.extractedText || cv.name || '';
  const r = await chat([
    { role: 'system', content: 'You are an ATS recruiter. Compare a job description to a CV and return strict JSON: {"score": 0-100, "analysis_report": {"matched_keywords":[],"missing_keywords":[],"summary_comment":""}}.' },
    { role: 'user', content: `JOB:\n${job.jobDescription || job.jobTitle}\n\nCV:\n${cvText}` },
  ], { json: true });
  if (r.stub) {
    return { score: 0, analysis_report: { matched_keywords: [], missing_keywords: [], summary_comment: 'AI not configured.' } };
  }
  try {
    const parsed = JSON.parse(r.content);
    return { score: Math.max(0, Math.min(100, parseInt(parsed.score, 10) || 0)), analysis_report: parsed.analysis_report };
  } catch {
    return { score: 0, analysis_report: { matched_keywords: [], missing_keywords: [], summary_comment: 'Could not parse AI response.' } };
  }
}

export async function analyzeRawMatch(jobDescription, cvContent) {
  const r = await chat([
    { role: 'system', content: 'Score how well a CV matches a job description. Reply strict JSON: {"score":0-100,"matched_keywords":[],"missing_keywords":[],"recommendations":[]}.' },
    { role: 'user', content: `JOB:\n${jobDescription}\n\nCV:\n${cvContent}` },
  ], { json: true });
  if (r.stub) {
    return { score: 0, matched_keywords: [], missing_keywords: [], recommendations: ['Configure OPENAI_API_KEY to enable analysis.'] };
  }
  try { return JSON.parse(r.content); } catch { return { score: 0, error: 'Parse failed' }; }
}

export async function tailorCv(jobDescription, cvContent) {
  const r = await chat([
    { role: 'system', content: 'You write a one-page tailoring cover letter / addendum (HTML) that highlights how a candidate matches a specific role. Return clean HTML only.' },
    { role: 'user', content: `JOB:\n${jobDescription}\n\nCV:\n${cvContent}` },
  ]);
  if (r.stub) {
    return '<h2>Tailored Cover (stub)</h2><p>Configure OPENAI_API_KEY to generate a real tailored cover.</p>';
  }
  return r.content;
}
