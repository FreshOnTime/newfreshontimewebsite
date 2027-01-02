import type { ZodError } from 'zod';

/** Turns the first validation problem into something a person can act on, e.g. "Title: String must contain at least 5 character(s)". */
export function inputIssue(error: ZodError, labels: Record<string, string> = {}) {
  const issue = error.issues[0];
  if (!issue) return 'Check the submitted fields.';
  const path = issue.path.filter(part => typeof part === 'string').join('.');
  const label = labels[path] ?? path;
  const message = issue.code === 'too_small' && issue.type === 'string'
    ? issue.minimum === 1 ? 'is required' : `needs at least ${issue.minimum} characters`
    : issue.code === 'too_big' && issue.type === 'string' ? `can have up to ${issue.maximum} characters`
    : issue.code === 'too_big' && issue.type === 'array' ? `can have up to ${issue.maximum} entries`
    : issue.code === 'invalid_union' ? 'is not valid'
    : null;
  if (message) return label ? `${label} ${message}.` : 'Check the submitted fields.';
  return label && issue.message.startsWith('Invalid') ? `${label}: ${issue.message}` : issue.message;
}
