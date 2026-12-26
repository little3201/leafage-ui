import { api } from "@/boot/axios";
import { SERVER_URL } from "@/constants";
import type { AccessLog, Filter, Pagination } from "@/types";
import { dealFilters } from "@/utils";

/**
 * Retrieve rows
 * @param pagination Pagination and sort parameters
 * @param filters Optional filter or sort parameters
 * @returns Rows data
 */
export const retrieveAccessLogs = (
  pagination: Pagination,
  filter?: Filter<AccessLog>
) => {
  const filters = dealFilters(filter);
  return api.get(SERVER_URL.ACCESS_LOG, {
    params: { ...pagination, page: pagination.page - 1, filters }
  });
};

/**
 * Remove a row
 * @param id Row ID
 * @returns Deletion status
 */
export const removeAccessLog = (id: number) => {
  return api.delete(`${SERVER_URL.ACCESS_LOG}/${id}`);
};

/**
 * Remove all rows
 * @returns Deletion status
 */
export const clearAccessLogs = () => {
  return api.delete(`${SERVER_URL.ACCESS_LOG}`);
};
