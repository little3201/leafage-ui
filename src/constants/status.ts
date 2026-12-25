export const scheduleStatus: {
  [key: string]: "primary" | "positive" | "info" | "warning" | "negative";
} = {
  PENDING: "info",
  RUNNING: "primary",
  SUCCEED: "positive",
  FAILED: "negative",
  CANCELED: "warning"
};

export const schemaStatus: { [key: string]: "primary" | "success" | "info" } = {
  DRAFT: "primary",
  PUBLISHED: "success",
  ARCHIVED: "info"
};

export const messageStatus: {
  [key: string]: "primary" | "success" | "warning";
} = {
  DRAFT: "primary",
  PUBLISHED: "success",
  REVOKED: "warning"
};
