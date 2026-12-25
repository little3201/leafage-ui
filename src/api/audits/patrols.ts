import { api } from "@/boot/axios";
import { SERVER_URL } from "@/constants";
import type { Patrol, Filter, Pagination } from "@/types";
import { dealFilters } from "@/utils";

/**
 * Retrieve rows
 * @param pagination Pagination and sort parameters
 * @param filter Optional filter or sort parameters
 * @returns Rows data
 */
export const retrievePatrols = (
  pagination: Pagination,
  filter?: Filter<Patrol>
) => {
  const filters = dealFilters(filter);
  return api.get(SERVER_URL.AUDIT_PATROL, {
    params: { ...pagination, page: pagination.page - 1, filters }
  });
};

/**
 * Fetch a specific row
 * @param id Row ID
 * @returns Row data
 */
export const fetchPatrol = (id: number) => {
  return api.get(`${SERVER_URL.AUDIT_PATROL}/${id}`);
};

/**
 * Create a new row
 * @param row Row data
 * @returns Created row
 */
export const createPatrol = (row: Patrol) => {
  return api.post(SERVER_URL.AUDIT_PATROL, row);
};

/**
 * Modify an existing row
 * @param id Row ID
 * @param row Updated row data
 * @returns Modified row
 */
export const modifyPatrol = (id: number, row: Patrol) => {
  return api.put(`${SERVER_URL.AUDIT_PATROL}/${id}`, row);
};

/**
 * Enable an existing row
 * @param id Row ID
 * @returns Enable result
 */
export const enablePatrol = (id: number) => {
  return api.patch(`${SERVER_URL.AUDIT_PATROL}/${id}/enable`);
};

/**
 * Disable an existing row
 * @param id Row ID
 * @returns Disable result
 */
export const disablePatrol = (id: number) => {
  return api.patch(`${SERVER_URL.AUDIT_PATROL}/${id}/disable`);
};

/**
 * Remove a row
 * @param id Row ID
 * @returns Deletion status
 */
export const removePatrol = (id: number) => {
  return api.delete(`${SERVER_URL.AUDIT_PATROL}/${id}`);
};
