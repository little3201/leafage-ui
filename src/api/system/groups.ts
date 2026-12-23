import { api } from "@/boot/axios";
import { SERVER_URL } from "@/constants";
import type { Filter, Group, Pagination, PrivilegeActions } from "@/types";
import { dealFilters } from "@/utils";

/**
 * Retrieve rows
 * @param pagination Pagination and sort parameters
 * @param filters Optional filter or sort parameters
 * @returns Rows data
 */
export const retrieveGroups = (
  pagination: Pagination,
  filter?: Filter<Group>
) => {
  const filters = dealFilters(filter);
  return api.get(SERVER_URL.GROUP, {
    params: { ...pagination, page: pagination.page - 1, filters }
  });
};

/**
 * Fetch row tree structure
 * @returns tree data
 */
export const retrieveGroupTree = () => {
  return api.get(`${SERVER_URL.GROUP}/tree`);
};

/**
 * Retrieve members for a specific row
 * @returns realtion data
 */
export const retrieveGroupMembers = (id: number) => {
  return api.get(`${SERVER_URL.GROUP}/${id}/members`);
};

/**
 * Retrieve privileges for a specific row
 * @returns realtion data
 */
export const retrieveGroupRoles = (id: number) => {
  return api.get(`${SERVER_URL.GROUP}/${id}/roles`);
};

/**
 * Retrieve privileges for a specific row
 * @returns realtion data
 */
export const retrieveGroupPrivileges = (id: number) => {
  return api.get(`${SERVER_URL.GROUP}/${id}/privileges`);
};

/**
 * Fetch a specific row
 * @param id Row ID
 * @returns Row data
 */
export const fetchGroup = (id: number) => {
  return api.get(`${SERVER_URL.GROUP}/${id}`);
};

/**
 * Create a new row
 * @param row Row data
 * @returns Created row
 */
export const createGroup = (row: Group) => {
  return api.post(SERVER_URL.GROUP, row);
};

/**
 * Modify an existing row
 * @param id Row ID
 * @param row Updated row data
 * @returns Modified row
 */
export const modifyGroup = (id: number, row: Group) => {
  return api.put(`${SERVER_URL.GROUP}/${id}`, row);
};

/**
 * Enable or Disable an existing row
 * @param id Row ID
 * @returns Enable or Disable result
 */
export const enableGroup = (id: number) => {
  return api.patch(`${SERVER_URL.GROUP}/${id}`);
};

/**
 * Remove a row
 * @param id Row ID
 * @returns Deletion status
 */
export const removeGroup = (id: number) => {
  return api.delete(`${SERVER_URL.GROUP}/${id}`);
};

/**
 * Add members for a specific row
 * @param id Row ID
 * @param usernames usernames
 */
export const addMembers = (id: number, usernames: string[]) => {
  return api.patch(`${SERVER_URL.GROUP}/${id}/members`, usernames);
};

/**
 * Remove members for a specific row
 * @param id Row ID
 * @param usernames usernames
 */
export const removeMembers = (id: number, usernames: string[]) => {
  const params = usernames ? { usernames: usernames.join(",") } : {};
  return api.delete(`${SERVER_URL.GROUP}/${id}/members`, { params });
};

/**
 * Add roles for a specific row
 * @param id Row ID
 * @param roleIds Role ids
 */
export const addRoles = (id: number, roleIds: number[]) => {
  return api.patch(`${SERVER_URL.GROUP}/${id}/roles`, roleIds);
};

/**
 * Remove members for a specific row
 * @param id Row ID
 * @param roleIds Role ids
 */
export const removeRoles = (id: number, roleIds: number[]) => {
  const params = roleIds ? { roleIds: roleIds.join(",") } : {};
  return api.delete(`${SERVER_URL.GROUP}/${id}/roles`, { params });
};

/**
 * Authorize privileges for a specific row
 * @param id Row ID
 * @param authorities Privilege actions
 * @returns Authorize result
 */
export const authorize = (id: number, authorities: PrivilegeActions[]) => {
  return api.patch(`${SERVER_URL.ROLE}/${id}/privileges`, authorities);
};

/**
 * Import rows
 * @param file file
 * @returns
 */
export const importGroups = (file: File) => {
  return api.postForm(`${SERVER_URL.GROUP}/import`, { file: file });
};
