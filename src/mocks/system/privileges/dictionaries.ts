import type { Privilege, PrivilegeTreeNode } from "@/types";
import { randomInt } from "../../util";

export const root_dictionaries: Privilege = {
  id: 1,
  superiorId: null,
  path: "dictionaries",
  component: "dictionaries",
  name: "dictionaries",
  count: 0,
  enabled: randomInt(2) > 0
};

export const nodes_dictionaries: Privilege[] = [
  {
    id: 6,
    superiorId: 1,
    path: "dictionaries",
    component: "system/dictionaries",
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
    enabled: randomInt(2) > 0
  }
];

export const tree_dictionaries: PrivilegeTreeNode[] = [
  {
    id: 5,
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
