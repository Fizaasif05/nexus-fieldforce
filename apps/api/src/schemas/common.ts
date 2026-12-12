import { z } from "zod";
import { objectIdSchema } from "@nexus/shared-types";

export const userIdParamsSchema = z.object({
  id: objectIdSchema,
});
