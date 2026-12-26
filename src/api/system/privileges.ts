import { api } from "@/boot/axios";
import { SERVER_URL } from "@/constants";
import type { Filter, Pagination, Privilege } from "@/types";
import { dealFilters } from "@/utils";

/**
 * Retrieve rows
 * @param pagination Pagination and sort parameters
 * @param filters Optional filter or sort parameters
 * @returns Rows data
 */
export const retrievePrivileges = (
  pagination: Pagination,
  filter?: Filter<Privilege>
) => {
  const filters = dealFilters(filter);
  return api.get(`${SERVER_URL.PRIVILEGE}`, {
    params: { ...pagination, page: pagination.page - 1, filters }
  });
};

/**
 * Get row subset
 * @param id Row ID
 * @returns Subset data
 */
export const retrievePrivilegeSubset = (id: number) => {
  return api.get(`${SERVER_URL.PRIVILEGE}/${id}/subset`);
};

/**
 * Fetch row tree structure
 * @returns tree data
 */
export const retrievePrivilegeTree = () => {
  return api.get(`${SERVER_URL.PRIVILEGE}/tree`);
};

/**
 * Modify an existing row
 * @param id Row ID
 * @param row Updated row data
 * @returns Modified row
 */
export const modifyPrivilege = (id: number, row: Privilege) => {
  return api.put(`${SERVER_URL.PRIVILEGE}/${id}`, row);
};

/**
 * Enable an existing row
 * @param id Row ID
 * @returns Enable result
 */
export const enablePrivilege = (id: number) => {
  return api.patch(`${SERVER_URL.PRIVILEGE}/${id}/enable`);
};

/**
 * Disable or Disable an existing row
 * @param id Row ID
 * @returns Disable result
 */
export const disablePrivilege = (id: number) => {
  return api.patch(`${SERVER_URL.PRIVILEGE}/${id}/disable`);
};

/**
 * Import rows
 * @param file file
 * @returns
 */
export const importPrivileges = (file: File) => {
  return api.postForm(`${SERVER_URL.PRIVILEGE}/import`, { file: file });
};
