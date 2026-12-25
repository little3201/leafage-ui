import { api } from "@/boot/axios";
import { SERVER_URL } from "@/constants";
import type { AuditLog, Filter, Pagination } from "@/types";
import { dealFilters } from "@/utils";

/**
 * Retrieve rows
 * @param pagination Pagination and sort parameters
 * @param filters Optional filter or sort parameters
 * @returns Rows data
 */
export const retrieveAuditLogs = (
  pagination: Pagination,
  filter?: Filter<AuditLog>
) => {
  const filters = dealFilters(filter);
  return api.get(SERVER_URL.AUDIT_LOG, {
    params: { ...pagination, page: pagination.page - 1, filters }
  });
};

/**
 * Remove a row
 * @param id Row ID
 * @returns Deletion status
 */
export const removeAuditLog = (id: number) => {
  return api.delete(`${SERVER_URL.AUDIT_LOG}/${id}`);
};
