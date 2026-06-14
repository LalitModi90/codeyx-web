import { z } from 'zod';

// ─── Shared helpers ───────────────────────────────────────────────────────────

/**
 * Accepts any string that is NOT a dangerous URI scheme.
 * Allows blank/empty, normal domains, https://, http://, relative paths, etc.
 */
const safeUrl = z
  .string()
  .max(2048, 'URL must be under 2048 characters')
  .refine(
    (val) => !val || !/^(javascript|data|vbscript):/i.test(val.trim()),
    { message: 'Invalid URL scheme' }
  )
  .optional()
  .default('');

// ─── Project Schemas ──────────────────────────────────────────────────────────

export const projectCreateSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .min(1, 'Title cannot be empty')
    .max(120, 'Title must be under 120 characters'),
  description: z.string().max(2000, 'Description must be under 2000 characters').optional().default(''),
  githubUrl: safeUrl,
  liveUrl: safeUrl,
  techStack: z
    .union([
      z.array(z.string().max(50)).max(20, 'Maximum 20 tech stack items'),
      z.string().max(500),
    ])
    .optional(),
  screenshotUrl: z.string().max(2048).optional().default(''),
  galleryUrls: z.array(z.string().max(2048)).max(4, 'Maximum 4 gallery images').optional().default([]),
  visibility: z.enum(['public', 'private']).optional().default('private'),
  featured: z.boolean().optional().default(false),
  isRepo: z.boolean().optional().default(false),
  repoName: z.string().max(120).optional().default(''),
});

export const projectUpdateSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  description: z.string().max(2000).optional(),
  githubUrl: safeUrl,
  liveUrl: safeUrl,
  techStack: z
    .union([
      z.array(z.string().max(50)).max(20),
      z.string().max(500),
    ])
    .optional(),
  screenshotUrl: z.string().max(2048).optional(),
  galleryUrls: z.array(z.string().max(2048)).max(4).optional(),
  visibility: z.enum(['public', 'private']).optional(),
  featured: z.boolean().optional(),
  deploymentStatus: z.string().max(50).optional(),
  deploymentProvider: z.string().max(50).optional(),
});

export const projectRatingSchema = z.object({
  rating: z
    .number({ required_error: 'Rating is required', invalid_type_error: 'Rating must be a number' })
    .int('Rating must be a whole number')
    .min(1, 'Rating must be at least 1')
    .max(5, 'Rating must be at most 5'),
  comment: z.string().max(500, 'Comment must be under 500 characters').optional().default(''),
});

// ─── Profile Schemas ──────────────────────────────────────────────────────────

const socialLinksSchema = z.object({
  linkedin: z.string().max(200).optional(),
  github:   z.string().max(200).optional(),
  twitter:  z.string().max(200).optional(),
  instagram: z.string().max(200).optional(),
  website:  safeUrl,
}).optional();

export const profileUpdateSchema = z.object({
  name:           z.string().max(80).optional(),
  username:       z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores').optional(),
  bio:            z.string().max(300).optional(),
  about:          z.string().max(2000).optional(),
  location:       z.string().max(100).optional(),
  college:        z.string().max(200).optional(),
  branch:         z.string().max(100).optional(),
  year:           z.string().max(10).optional(),
  degree:         z.string().max(100).optional(),
  jobRole:        z.string().max(100).optional(),
  portfolio:      safeUrl,
  email:          z.string().email('Invalid email format').optional(),
  bannerUrl:      z.string().max(2048).optional(),
  skills:         z.array(z.string().max(50)).max(30, 'Maximum 30 skills').optional(),
  socialLinks:    socialLinksSchema,
  publicSettings: z.object({ isPublic: z.boolean() }).optional(),
  courses:        z.array(z.any()).max(20).optional(),
  isOnboarded:    z.boolean().optional(),
}).strict();
