import type { Privilege, PrivilegeTreeNode } from "@/types";

export const root_dictionaries: Privilege = {
  id: 6,
  superiorId: null,
  path: "dictionaries",
  component: "dictionaries",
  name: "dictionaries",
  count: 0,
  enabled: true
};

export const nodes_dictionaries: Privilege[] = [
  {
    id: 6,
    superiorId: null,
    path: "dictionaries",
    component: "dictionaries",
    name: "dictionaries",
    actions: [
      "create",
      "modify",
      "remove",
      "import",
      "export",
      "enable",
      "disable"
    ],
    count: 0,
    enabled: true
  }
];

export const tree_dictionaries: PrivilegeTreeNode[] = [
  {
    id: 6,
    name: "dictionaries",
    meta: {
      path: "dictionaries",
      component: "dictionaries",
      actions: [
        "create",
        "modify",
        "remove",
        "import",
        "export",
        "enable",
        "disable"
      ]
    }
  }
];
