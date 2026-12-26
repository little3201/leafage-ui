import type { Privilege, PrivilegeTreeNode } from "@/types";

export const root_files: Privilege = {
  id: 13,
  superiorId: null,
  path: "files",
  component: "files",
  name: "files",
  actions: ["upload", "download", "remove", "enable", "disable"],
  count: 0,
  enabled: true
};

export const nodes_files: Privilege[] = [
  {
    id: 13,
    superiorId: null,
    name: "files",
    path: "files",
    component: "files",
    actions: ["upload", "download", "remove", "enable", "disable"],
    count: 0,
    enabled: true
  }
];

export const tree_files: PrivilegeTreeNode[] = [
  {
    id: 13,
    name: "files",
    meta: {
      path: "files",
      component: "files",
      actions: ["download", "upload", "remove", "enable", "disable"]
    }
  }
];
