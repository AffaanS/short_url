import { z } from "zod";
import type { FastifyRequest, FastifyReply } from "fastify";

export const createLinkSchema = z.object({
  targetUrl: z.string().url("targetUrl must be a valid URL"),
  slug: z
    .string()
    .regex(
      /^[a-zA-Z0-9_-]{3,30}$/,
      "slug must be 3-30 alphanumeric characters, hyphens, or underscores"
    )
    .optional(),
});

export type CreateLinkBody = z.infer<typeof createLinkSchema>;

export async function createLinkPreValidation(
  request: FastifyRequest<{ Body: unknown }>,
  reply: FastifyReply
): Promise<void> {
  const result = createLinkSchema.safeParse(request.body);
  if (!result.success) {
    const msg =
      result.error.issues[0]?.message ??
      result.error.message ??
      "Validation failed";
    return reply.code(400).send({
      error: "Bad Request",
      message: msg,
    });
  }
  (request as FastifyRequest<{ Body: CreateLinkBody }>).body = result.data;
}
