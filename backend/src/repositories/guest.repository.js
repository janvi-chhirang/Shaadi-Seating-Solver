import {
  PutCommand,
  GetCommand,
  QueryCommand,
  UpdateCommand,
  DeleteCommand,
  TransactWriteCommand,
} from "@aws-sdk/lib-dynamodb";

import { docClient } from "../config/dynamodb.js";
import { TABLE_NAME, GSI1_NAME } from "../utils/constants.js";

class GuestRepository {
  // Register a new guest
  async createGuest(guest) {
    const params = {
      TableName: TABLE_NAME,
      Item: {
        PK: `WEDDING#${guest.weddingId}`,
        SK: `GUEST#${guest.guestId}`,

        GSI1PK: `WEDDING#${guest.weddingId}#FAMILY#${guest.familyId}`,
        GSI1SK: `GUEST#${guest.guestId}`,

        entityType: "GUEST",
        ...guest,
        createdAt: new Date().toISOString(),
      },
      ConditionExpression:
        "attribute_not_exists(PK) AND attribute_not_exists(SK)",
    };

    await docClient.send(new PutCommand(params));

    return params.Item;
  }

  // Get one guest
  async getGuest(weddingId, guestId) {
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: `GUEST#${guestId}`,
        },
      }),
    );

    return result.Item || null;
  }

  // Get all guests of a wedding
  async getGuestsByWedding(weddingId) {
    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
        ExpressionAttributeValues: {
          ":pk": `WEDDING#${weddingId}`,
          ":sk": "GUEST#",
        },
      }),
    );

    return result.Items || [];
  }

  // Get guests belonging to one family using GSI1
  async getGuestsByFamily(weddingId, familyId) {
    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: GSI1_NAME,
        KeyConditionExpression: "GSI1PK = :gsi1pk",
        ExpressionAttributeValues: {
          ":gsi1pk": `WEDDING#${weddingId}#FAMILY#${familyId}`,
        },
      }),
    );

    return result.Items || [];
  }

  // Update guest details
  async updateGuest(weddingId, guestId, updates) {
    const allowedFields = [
      "name",
      "email",
      "phone",
      "familyId",
      "requiresAccessibleSeating",
    ];

    const fields = Object.keys(updates).filter((key) =>
      allowedFields.includes(key),
    );

    if (fields.length === 0) {
      throw new Error("No valid fields provided for update");
    }

    const expressionNames = {};
    const expressionValues = {};
    const updateExpressions = [];

    fields.forEach((field, index) => {
      const nameKey = `#field${index}`;
      const valueKey = `:value${index}`;

      expressionNames[nameKey] = field;
      expressionValues[valueKey] = updates[field];

      updateExpressions.push(`${nameKey} = ${valueKey}`);
    });

    // Keep GSI1 partition key synchronized when family changes
    if (fields.includes("familyId")) {
      expressionValues[":gsi1pk"] =
        `WEDDING#${weddingId}#FAMILY#${updates.familyId}`;

      updateExpressions.push("GSI1PK = :gsi1pk");
    }

    const result = await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: `GUEST#${guestId}`,
        },
        UpdateExpression: `SET ${updateExpressions.join(", ")}`,
        ExpressionAttributeNames: expressionNames,
        ExpressionAttributeValues: expressionValues,
        ConditionExpression: "attribute_exists(PK)",
        ReturnValues: "ALL_NEW",
      }),
    );

    return result.Attributes;
  }

  // Delete guest
  async deleteGuest(weddingId, guestId) {
    const result = await docClient.send(
      new DeleteCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: `GUEST#${guestId}`,
        },
        ConditionExpression: "attribute_exists(PK)",
        ReturnValues: "ALL_OLD",
      }),
    );

    return result.Attributes;
  }

  // Find every assignment belonging to a guest across all versions.
  async getAssignmentsForGuest(weddingId, guestId) {
    const items = [];
    let lastEvaluatedKey;

    do {
      const result = await docClient.send(
        new QueryCommand({
          TableName: TABLE_NAME,
          KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
          ExpressionAttributeValues: {
            ":pk": `WEDDING#${weddingId}`,
            ":prefix": "ASSIGNMENT#",
          },
          ConsistentRead: true,
          ExclusiveStartKey: lastEvaluatedKey,
        }),
      );

      items.push(
        ...(result.Items || []).filter((item) => item.guestId === guestId),
      );

      lastEvaluatedKey = result.LastEvaluatedKey;
    } while (lastEvaluatedKey);

    return items;
  }

  // Delete all assignments belonging to a guest and update version counts.
  async deleteGuestAssignments(weddingId, guestId) {
    const assignments = await this.getAssignmentsForGuest(weddingId, guestId);

    if (assignments.length === 0) {
      return {
        deletedCount: 0,
        affectedVersions: [],
      };
    }

    // Delete assignment records in DynamoDB transactions.
    for (let i = 0; i < assignments.length; i += 100) {
      const batch = assignments.slice(i, i + 100);

      await docClient.send(
        new TransactWriteCommand({
          TransactItems: batch.map((assignment) => ({
            Delete: {
              TableName: TABLE_NAME,
              Key: {
                PK: assignment.PK,
                SK: assignment.SK,
              },
            },
          })),
        }),
      );
    }

    // Recalculate counts for every affected version.
    const affectedVersions = [
      ...new Set(assignments.map((item) => item.version)),
    ];

    for (const version of affectedVersions) {
      const result = await docClient.send(
        new QueryCommand({
          TableName: TABLE_NAME,
          KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
          ExpressionAttributeValues: {
            ":pk": `WEDDING#${weddingId}`,
            ":prefix": `ASSIGNMENT#${version}#`,
          },
          ConsistentRead: true,
          Select: "COUNT",
        }),
      );

      const remainingCount = result.Count || 0;

      await docClient.send(
        new UpdateCommand({
          TableName: TABLE_NAME,
          Key: {
            PK: `WEDDING#${weddingId}`,
            SK: `VERSION#${version}`,
          },
          UpdateExpression: "SET guestCount = :count, assignmentCount = :count",
          ExpressionAttributeValues: {
            ":count": remainingCount,
          },
          ConditionExpression: "attribute_exists(PK)",
        }),
      );
    }

    return {
      deletedCount: assignments.length,
      affectedVersions,
    };
  }

  // Bulk register guests using retry-safe transactions
  async bulkCreateGuests(guests, importId) {
    const BATCH_SIZE = 99;
    let createdCount = 0;
    let skippedCount = 0;

    for (let i = 0; i < guests.length; i += BATCH_SIZE) {
      const batch = guests.slice(i, i + BATCH_SIZE);
      const batchNumber = Math.floor(i / BATCH_SIZE);

      const markerKey = {
        PK: `WEDDING#${guests[0].weddingId}`,
        SK: `IMPORT#${importId}#BATCH#${batchNumber}`,
      };

      // Check whether this batch has already been committed
      const existingMarker = await docClient.send(
        new GetCommand({
          TableName: TABLE_NAME,
          Key: markerKey,
          ConsistentRead: true,
        }),
      );

      if (existingMarker.Item) {
        skippedCount += batch.length;
        continue;
      }

      // Prepare guest records
      const transactItems = batch.map((guest) => ({
        Put: {
          TableName: TABLE_NAME,
          Item: {
            PK: `WEDDING#${guest.weddingId}`,
            SK: `GUEST#${guest.guestId}`,
            GSI1PK: `WEDDING#${guest.weddingId}#FAMILY#${guest.familyId}`,
            GSI1SK: `GUEST#${guest.guestId}`,
            entityType: "GUEST",
            ...guest,
            createdAt: new Date().toISOString(),
          },
          ConditionExpression:
            "attribute_not_exists(PK) AND attribute_not_exists(SK)",
        },
      }));

      // Add batch completion marker
      transactItems.push({
        Put: {
          TableName: TABLE_NAME,
          Item: {
            ...markerKey,
            entityType: "IMPORT_BATCH",
            importId,
            batchNumber,
            guestCount: batch.length,
            status: "COMPLETED",
            completedAt: new Date().toISOString(),
          },
          ConditionExpression:
            "attribute_not_exists(PK) AND attribute_not_exists(SK)",
        },
      });

      try {
        await docClient.send(
          new TransactWriteCommand({
            TransactItems: transactItems,
          }),
        );

        createdCount += batch.length;
      } catch (error) {
        // Check whether another attempt committed this batch
        const markerAfterFailure = await docClient.send(
          new GetCommand({
            TableName: TABLE_NAME,
            Key: markerKey,
            ConsistentRead: true,
          }),
        );

        if (markerAfterFailure.Item) {
          skippedCount += batch.length;
        } else {
          throw error;
        }
      }
    }

    return {
      createdCount,
      skippedCount,
    };
  }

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
      }),
    );

    return item;
  }

  // Get an import tracking record
  async getImportRecord(weddingId, importId) {
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: `IMPORT#${importId}`,
        },
        ConsistentRead: true,
      }),
    );

    return result.Item || null;
  }

  // Mark the entire import as completed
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
      }),
    );

    return result.Attributes;
  }
}

export default new GuestRepository();
