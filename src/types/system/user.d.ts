import type { AudtiMetadata } from "../global";
import type { PrivilegeTreeNode } from "./privilege";
import type { Role } from "./roles";

export interface User extends AudtiMetadata {
  username: string;
  fullName: string;
  email: string;
  roles?: Role[];
  enabled?: boolean;
}

export interface Userinfo {
  username: string;
  fullName: string;
  accessToken: string;
  idToken: string;
  email: string;
  privileges: PrivilegeTreeNode[];
  routesAdded: boolean;
}
