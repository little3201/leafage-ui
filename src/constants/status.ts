export const scheduleStatus: {
  [key: string]: "primary" | "positive" | "info" | "warning" | "negative";
} = {
  PENDING: "info",
  RUNNING: "primary",
  SUCCEED: "positive",
  FAILED: "negative",
  CANCELED: "warning"
};

export const schemaStatus: { [key: string]: "primary" | "positive" | "info" } =
  {
    DRAFT: "primary",
    PUBLISHED: "positive",
    ARCHIVED: "info"
  };

export const messageStatus: {
  [key: string]: "primary" | "positive" | "warning";
} = {
  DRAFT: "primary",
  PUBLISHED: "positive",
  REVOKED: "warning"
};
