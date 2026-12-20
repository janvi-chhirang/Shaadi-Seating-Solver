
import {
  PutCommand,
  GetCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";

import { docClient } from "../config/dynamodb.js";
import { TABLE_NAME } from "../utils/constants.js";

class ImportRepository {
  // Create an import tracking record
  async createImportRecord(weddingId, importId, totalGuests, requestHash) {
    const item = {
      PK: `WEDDING#${weddingId}`,
      SK: `IMPORT#${importId}`,
      entityType: "IMPORT",
      importId,
      status: "PROCESSING",
      totalGuests,
      requestHash,
      createdAt: new Date().toISOString(),
    };

    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: item,
        ConditionExpression:
          "attribute_not_exists(PK) AND attribute_not_exists(SK)",
      })
    );

    return item;
  }

  // Get an existing import record
  async getImportRecord(weddingId, importId) {
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: `IMPORT#${importId}`,
        },
        ConsistentRead: true,
      })
    );

    return result.Item || null;
  }

  // Mark an import as completed
  async completeImport(weddingId, importId, createdCount, skippedCount) {
    const result = await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: `IMPORT#${importId}`,
        },
        UpdateExpression:
          "SET #status = :status, createdCount = :created, skippedCount = :skipped, completedAt = :completedAt",
        ExpressionAttributeNames: {
          "#status": "status",
        },
        ExpressionAttributeValues: {
          ":status": "COMPLETED",
          ":created": createdCount,
          ":skipped": skippedCount,
          ":completedAt": new Date().toISOString(),
        },
        ConditionExpression: "attribute_exists(PK)",
        ReturnValues: "ALL_NEW",
      })
    );

    return result.Attributes;
  }
}

export default new ImportRepository();
