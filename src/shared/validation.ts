import { z } from 'zod';

export const primitiveKindSchema = z.enum([
  'box',
  'text',
  'heading',
  'button',
  'input',
  'select',
  'checkbox',
  'badge',
  'avatar',
  'image',
  'table',
  'divider',
  'modal'
]);

export const wireframePrimitiveSchema = z.object({
  id: z.string().min(1).max(80),
  kind: primitiveKindSchema,
  x: z.number().finite().min(-2000).max(10000),
  y: z.number().finite().min(-2000).max(20000),
  width: z.number().finite().positive().max(10000),
  height: z.number().finite().positive().max(20000),
  label: z.string().max(300).optional(),
  placeholder: z.string().max(300).optional(),
  zIndex: z.number().int().min(-100).max(1000).optional(),
  meta: z.record(z.union([z.string(), z.number(), z.boolean()])).optional()
});

export const wireframeSpecSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(140),
  description: z.string().max(500).optional(),
  viewportWidth: z.number().finite().positive().max(4096),
  viewportHeight: z.number().finite().positive().max(12000),
  primitives: z.array(wireframePrimitiveSchema).min(1).max(500)
});

export const compileRequestSchema = z.union([
  z.object({
    spec: wireframeSpecSchema
  }),
  z.object({
    svg: z.string().min(10).max(250000),
    name: z.string().min(1).max(140).optional(),
    id: z.string().min(1).max(80).optional()
  })
]);

export const evaluateRequestSchema = z.object({
  sketchId: z.string().min(1).max(80).optional(),
  spec: wireframeSpecSchema.optional(),
  svg: z.string().min(10).max(250000).optional()
}).refine((val) => Boolean(val.spec || val.svg || val.sketchId), {
  message: 'Provide spec, svg, or sketchId'
});

export const createSketchSchema = z.object({
  id: z.string().min(1).max(80).optional(),
  name: z.string().min(1).max(140),
  description: z.string().max(500).optional(),
  sourceType: z.enum(['json', 'svg']).default('json'),
  spec: wireframeSpecSchema.optional(),
  rawSvg: z.string().min(10).max(250000).optional()
}).refine((val) => Boolean(val.spec || val.rawSvg), {
  message: 'Provide spec or rawSvg'
});
