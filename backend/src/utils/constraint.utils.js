
import { createHash } from "crypto";

export const generateConstraintHash = (constraint) => {
  const guestIds = [...constraint.guestIds].sort();

  let uniqueData = {
    constraintType: constraint.constraintType,
    guestIds,
  };

  if (constraint.constraintType === "PREFERRED_ZONE") {
    uniqueData.zone = constraint.zone;
  }

  if (constraint.constraintType === "PREFERRED_TABLE") {
    uniqueData.tableId = constraint.tableId;
  }

  const normalizedData = JSON.stringify(uniqueData);

  return createHash("sha256")
    .update(normalizedData)
    .digest("hex");
};
