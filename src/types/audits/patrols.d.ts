import type { User } from "../system/user";

export interface Patrol extends User {
  role: string;
}
