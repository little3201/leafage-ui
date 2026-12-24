import type { AudtiMetadata } from "../global";

export interface Role extends AudtiMetadata {
  name: string;
  code: string;
  enabled?: boolean;
}
