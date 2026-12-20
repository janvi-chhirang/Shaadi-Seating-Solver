import {
  PutCommand,
  GetCommand,
  QueryCommand,
  UpdateCommand,
  TransactWriteCommand,
} from "@aws-sdk/lib-dynamodb";

import { docClient } from "../config/dynamodb.js";
import { TABLE_NAME, GSI1_NAME } from "../utils/constants.js";

class AssignmentRepository {
  // Create a version in CREATING state.
  async createVersion(weddingId, version, metadata = {}) {
    const item = {
      ...metadata,
      PK: `WEDDING#${weddingId}`,
      SK: `VERSION#${version}`,
      entityType: "ASSIGNMENT_VERSION",
      version,
      status: "CREATING",
      createdAt: new Date().toISOString(),
    };

    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: item,
        ConditionExpression: "attribute_not_exists(PK)",
      }),
    );

    return item;
  }

  // Save assignments in batches of at most 100.
  async saveAssignments(weddingId, version, assignments) {
    let savedCount = 0;

    for (let i = 0; i < assignments.length; i += 100) {
      const batch = assignments.slice(i, i + 100);

      const transactItems = batch.map((assignment) => ({
        Put: {
          TableName: TABLE_NAME,
          Item: {
            PK: `WEDDING#${weddingId}`,
            SK: `ASSIGNMENT#${version}#${assignment.guestId}`,
            GSI1PK: `WEDDING#${weddingId}#${version}#TABLE#${assignment.tableId}`,
            GSI1SK: `SEAT#${String(assignment.seatNumber).padStart(2, "0")}`,
            entityType: "ASSIGNMENT",
            guestId: assignment.guestId,
            tableId: assignment.tableId,
            seatNumber: assignment.seatNumber,
            version,
            createdAt: new Date().toISOString(),
          },
          ConditionExpression: "attribute_not_exists(PK)",
        },
      }));

      await docClient.send(
        new TransactWriteCommand({
          TransactItems: transactItems,
        }),
      );

      savedCount += batch.length;
    }

    return { savedCount };
  }

  // Retrieve every assignment for a version.
  async getAssignmentsByVersion(weddingId, version) {
    const items = [];
    let lastEvaluatedKey;

    do {
      const result = await docClient.send(
        new QueryCommand({
          TableName: TABLE_NAME,
          KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
          ExpressionAttributeValues: {
            ":pk": `WEDDING#${weddingId}`,
            ":prefix": `ASSIGNMENT#${version}#`,
          },
          ConsistentRead: true,
          ExclusiveStartKey: lastEvaluatedKey,
        }),
      );

      items.push(...(result.Items || []));
      lastEvaluatedKey = result.LastEvaluatedKey;
    } while (lastEvaluatedKey);

    return items;
  }

  // Retrieve assignments for a particular table.
  async getAssignmentsByTable(weddingId, version, tableId) {
    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: GSI1_NAME,
        KeyConditionExpression: "GSI1PK = :pk",
        ExpressionAttributeValues: {
          ":pk": `WEDDING#${weddingId}#${version}#TABLE#${tableId}`,
        },
      }),
    );

    return result.Items || [];
  }

  // Retrieve version metadata.
  async getVersion(weddingId, version) {
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: `VERSION#${version}`,
        },
        ConsistentRead: true,
      }),
    );

    return result.Item || null;
  }

  // Retrieve all published versions for a wedding.
  async getPublishedVersions(weddingId) {
    const items = [];
    let lastEvaluatedKey;

    do {
      const result = await docClient.send(
        new QueryCommand({
          TableName: TABLE_NAME,
          KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
          ExpressionAttributeValues: {
            ":pk": `WEDDING#${weddingId}`,
            ":prefix": "VERSION#",
          },
          ConsistentRead: true,
          ExclusiveStartKey: lastEvaluatedKey,
        }),
      );

      items.push(...(result.Items || []));
      lastEvaluatedKey = result.LastEvaluatedKey;
    } while (lastEvaluatedKey);

    return items
      .filter((item) => item.status === "PUBLISHED")
      .sort(
        (a, b) =>
          new Date(b.publishedAt || b.createdAt).getTime() -
          new Date(a.publishedAt || a.createdAt).getTime(),
      );
  }

  // Mark a version as a valid draft after verification.
  async completeVersion(weddingId, version, assignmentCount) {
    await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: `VERSION#${version}`,
        },
        UpdateExpression:
          "SET #status = :draft, assignmentCount = :count, completedAt = :now",
        ConditionExpression: "#status = :creating",
        ExpressionAttributeNames: {
          "#status": "status",
        },
        ExpressionAttributeValues: {
          ":draft": "DRAFT",
          ":creating": "CREATING",
          ":count": assignmentCount,
          ":now": new Date().toISOString(),
        },
      }),
    );
  }

  // Mark an interrupted version as failed.
  async failVersion(weddingId, version, reason) {
    await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: `VERSION#${version}`,
        },
        UpdateExpression:
          "SET #status = :failed, failureReason = :reason, failedAt = :now",
        ConditionExpression: "#status = :creating",
        ExpressionAttributeNames: {
          "#status": "status",
        },
        ExpressionAttributeValues: {
          ":failed": "FAILED",
          ":creating": "CREATING",
          ":reason": String(reason).slice(0, 500),
          ":now": new Date().toISOString(),
        },
      }),
    );
  }

  // Publish only a completed draft.
  async publishVersion(weddingId, version) {
    const now = new Date().toISOString();

    await docClient.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Update: {
              TableName: TABLE_NAME,
              Key: {
                PK: `WEDDING#${weddingId}`,
                SK: `VERSION#${version}`,
              },
              UpdateExpression: "SET #status = :published, publishedAt = :now",
              ConditionExpression: "#status = :draft",
              ExpressionAttributeNames: {
                "#status": "status",
              },
              ExpressionAttributeValues: {
                ":published": "PUBLISHED",
                ":draft": "DRAFT",
                ":now": now,
              },
            },
          },
          {
            Put: {
              TableName: TABLE_NAME,
              Item: {
                PK: `WEDDING#${weddingId}`,
                SK: "ACTIVE_ASSIGNMENT",
                activeVersion: version,
                updatedAt: now,
              },
            },
          },
        ],
      }),
    );

    return {
      version,
      status: "PUBLISHED",
      publishedAt: now,
    };
  }

  // Restore a previously published version.
  // Historical assignment records are never modified.
  async restoreVersion(weddingId, version) {
    const now = new Date().toISOString();

    await docClient.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Update: {
              TableName: TABLE_NAME,
              Key: {
                PK: `WEDDING#${weddingId}`,
                SK: `VERSION#${version}`,
              },
              UpdateExpression: "SET lastRestoredAt = :now",
              ConditionExpression:
                "#status = :published AND attribute_exists(PK)",
              ExpressionAttributeNames: {
                "#status": "status",
              },
              ExpressionAttributeValues: {
                ":published": "PUBLISHED",
                ":now": now,
              },
            },
          },
          {
            Put: {
              TableName: TABLE_NAME,
              Item: {
                PK: `WEDDING#${weddingId}`,
                SK: "ACTIVE_ASSIGNMENT",
                activeVersion: version,
                updatedAt: now,
                restoredAt: now,
              },
            },
          },
        ],
      }),
    );

    return {
      version,
      status: "PUBLISHED",
      restoredAt: now,
    };
  }

  // Permanently delete an inactive published arrangement and its assignments.
  async deletePublishedVersion(weddingId, version) {
    const assignments = await this.getAssignmentsByVersion(weddingId, version);

    const now = new Date().toISOString();

    // Delete in chunks, reserving transaction operations for safety checks.
    const chunkSize = 98;

    for (let i = 0; i < assignments.length; i += chunkSize) {
      const batch = assignments.slice(i, i + chunkSize);
      const isLastBatch = i + chunkSize >= assignments.length;

      const transactItems = [
        {
          ConditionCheck: {
            TableName: TABLE_NAME,
            Key: {
              PK: `WEDDING#${weddingId}`,
              SK: "ACTIVE_ASSIGNMENT",
            },
            ConditionExpression:
              "attribute_not_exists(activeVersion) OR activeVersion <> :version",
            ExpressionAttributeValues: {
              ":version": version,
            },
          },
        },
        ...(!isLastBatch
          ? [
              {
                ConditionCheck: {
                  TableName: TABLE_NAME,
                  Key: {
                    PK: `WEDDING#${weddingId}`,
                    SK: `VERSION#${version}`,
                  },
                  ConditionExpression: "#status = :published",
                  ExpressionAttributeNames: {
                    "#status": "status",
                  },
                  ExpressionAttributeValues: {
                    ":published": "PUBLISHED",
                  },
                },
              },
            ]
          : []),
        ...batch.map((assignment) => ({
          Delete: {
            TableName: TABLE_NAME,
            Key: {
              PK: assignment.PK,
              SK: assignment.SK,
            },
          },
        })),
        ...(isLastBatch
          ? [
              {
                Delete: {
                  TableName: TABLE_NAME,
                  Key: {
                    PK: `WEDDING#${weddingId}`,
                    SK: `VERSION#${version}`,
                  },
                  ConditionExpression: "#status = :published",
                  ExpressionAttributeNames: {
                    "#status": "status",
                  },
                  ExpressionAttributeValues: {
                    ":published": "PUBLISHED",
                  },
                },
              },
            ]
          : []),
      ];

      await docClient.send(
        new TransactWriteCommand({
          TransactItems: transactItems,
        }),
      );
    }

    // Handle versions with zero assignment records.
    if (assignments.length === 0) {
      await docClient.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              ConditionCheck: {
                TableName: TABLE_NAME,
                Key: {
                  PK: `WEDDING#${weddingId}`,
                  SK: "ACTIVE_ASSIGNMENT",
                },
                ConditionExpression:
                  "attribute_not_exists(activeVersion) OR activeVersion <> :version",
                ExpressionAttributeValues: {
                  ":version": version,
                },
              },
            },
            {
              Delete: {
                TableName: TABLE_NAME,
                Key: {
                  PK: `WEDDING#${weddingId}`,
                  SK: `VERSION#${version}`,
                },
                ConditionExpression: "#status = :published",
                ExpressionAttributeNames: {
                  "#status": "status",
                },
                ExpressionAttributeValues: {
                  ":published": "PUBLISHED",
                },
              },
            },
          ],
        }),
      );
    }

    return {
      version,
      deletedAssignments: assignments.length,
      deletedAt: now,
    };
  }

  // Move a guest within a draft version.
  async moveGuest(weddingId, version, guestId, tableId, seatNumber) {
    const item = {
      PK: `WEDDING#${weddingId}`,
      SK: `ASSIGNMENT#${version}#${guestId}`,
      GSI1PK: `WEDDING#${weddingId}#${version}#TABLE#${tableId}`,
      GSI1SK: `SEAT#${String(seatNumber).padStart(2, "0")}`,
      entityType: "ASSIGNMENT",
      guestId,
      tableId,
      seatNumber,
      version,
      updatedAt: new Date().toISOString(),
    };

    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: item,
        ConditionExpression: "attribute_exists(PK)",
      }),
    );

    return item;
  }

  // Retrieve currently active version.
  async getActiveVersion(weddingId) {
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: "ACTIVE_ASSIGNMENT",
        },
        ConsistentRead: true,
      }),
    );

    return result.Item?.activeVersion || null;
  }
}

export default new AssignmentRepository();
