import type { User, PrivilegeTreeNode } from "@/types";
import { acceptHMRUpdate, defineStore } from "pinia";

interface UserState {
  user: User | null;
  privileges: PrivilegeTreeNode[];
  accessToken: string;
  idToken: string;
  routesAdded: boolean;
}

export const useUserStore = defineStore("user", {
  state: (): UserState => ({
    user: null,
    privileges: [] as PrivilegeTreeNode[],
    accessToken: "",
    idToken: "",
    routesAdded: false
  }),
  getters: {
    privilegeMap(state) {
      const map = new Map<string, Set<string>>();

      function traverse(nodes: PrivilegeTreeNode[]) {
        for (const node of nodes) {
          if (node.meta?.path) {
            map.set(node.meta.path, new Set(node.meta.actions ?? []));
          }

          if (node.children?.length) {
            traverse(node.children);
          }
        }
      }

      traverse(state.privileges);
      return map;
    }
  },
  actions: {
    setUser(user: User) {
      this.user = user;
    },

    setPrivileges(privileges: PrivilegeTreeNode[]) {
      this.privileges = privileges;
    },

    setAccessToken(token: string) {
      this.accessToken = token;
    },

    setIdToken(token: string) {
      this.idToken = token;
    },

    setRoutesAdded(routesAdded: boolean) {
      this.routesAdded = routesAdded;
    }
  }
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useUserStore, import.meta.hot));
}
