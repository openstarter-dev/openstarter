import * as z from "zod/mini";

export const listSearchParams = z.object({
  page: z._default(z.catch(z.pipe(z.coerce.number(), z.int().check(z.gte(1))), 1), 1),
});
export type ListSearch = z.infer<typeof listSearchParams>;

export const listUsersSearchParams = z.extend(listSearchParams, {
  q: z._default(
    z.pipe(
      z.catch(z.string(), ""),
      z.transform((value) => value.slice(0, 200)),
    ),
    "",
  ),
});
export type ListUsersSearch = z.infer<typeof listUsersSearchParams>;

export const LIST_PAGE_SIZE = 20;

export function countTotalPages(total: number, pageSize: number = LIST_PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize));
}
