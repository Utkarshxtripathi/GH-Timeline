import { z } from "zod";

import { repositoryUrlSchema } from "./common";

export const addTrackedRepositorySchema = z.object({
  repositoryUrl: repositoryUrlSchema,
});

export type AddTrackedRepositoryInput = z.infer<typeof addTrackedRepositorySchema>;

export const trackedRepositoryEventFiltersSchema = z
  .object({
    commits: z.boolean(),
    issues: z.boolean(),
    pullRequests: z.boolean(),
    releases: z.boolean(),
  })
  .refine((filters) => Object.values(filters).some(Boolean), {
    message: "At least one event type must be selected.",
  });

export const updateTrackedEventFiltersSchema = z.object({
  filters: trackedRepositoryEventFiltersSchema,
  trackedRepositoryId: z.string().min(1),
});

export const removeTrackedRepositorySchema = z.object({
  trackedRepositoryId: z.string().min(1),
});

export type TrackedRepositoryEventFilters = z.infer<typeof trackedRepositoryEventFiltersSchema>;
export type UpdateTrackedEventFiltersInput = z.infer<typeof updateTrackedEventFiltersSchema>;
export type RemoveTrackedRepositoryInput = z.infer<typeof removeTrackedRepositorySchema>;
