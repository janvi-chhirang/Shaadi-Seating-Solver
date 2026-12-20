import {
  PutCommand,
  GetCommand,
  QueryCommand,
  TransactWriteCommand,
} from "@aws-sdk/lib-dynamodb";

import { docClient } from "../config/dynamodb.js";
import { TABLE_NAME, GSI1_NAME } from "../utils/constants.js";
import { generateConstraintHash } from "../utils/constraint.utils.js";

class ConstraintRepository {
  async createConstraint(constraint) {
    if (!Array.isArray(constraint?.guestIds)) {
      throw new Error("guestIds must be an array");
    }

    const hash = generateConstraintHash(constraint);

    const pk = `WEDDING#${constraint.weddingId}`;

    const item = {
      ...constraint,
      PK: pk,
      SK: `RULE#${constraint.constraintId}`,
      GSI1PK: `${pk}#CONSTRAINTS`,
      GSI1SK: `RULE#${constraint.constraintType}#${constraint.constraintId}`,
      entityType: "CONSTRAINT",
      createdAt: new Date().toISOString(),
    };

    try {
      await docClient.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: TABLE_NAME,
                Item: item,
                ConditionExpression: "attribute_not_exists(PK)",
              },
            },
            {
              Put: {
                TableName: TABLE_NAME,
                Item: {
                  PK: pk,
                  SK: `UNIQUE#${hash}`,
                  entityType: "CONSTRAINT_UNIQUENESS",
                  constraintId: constraint.constraintId,
                  createdAt: new Date().toISOString(),
                },
                ConditionExpression: "attribute_not_exists(PK)",
              },
            },
          ],
        }),
      );
    } catch (error) {
      if (error.name === "TransactionCanceledException") {
        const marker = await docClient.send(
          new GetCommand({
            TableName: TABLE_NAME,
            Key: {
              PK: pk,
              SK: `UNIQUE#${hash}`,
            },
            ConsistentRead: true,
          }),
        );

        if (marker.Item) {
          const duplicateError = new Error("This constraint already exists");
          duplicateError.statusCode = 409;
          throw duplicateError;
        }
      }

      throw error;
    }

    return item;
  }

  async getConstraint(weddingId, constraintId) {
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: `RULE#${constraintId}`,
        },
      }),
    );

    return result.Item || null;
  }

  async getConstraintsByWedding(weddingId) {
    const items = [];
    let lastEvaluatedKey;

    do {
      const result = await docClient.send(
        new QueryCommand({
          TableName: TABLE_NAME,
          KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
          ExpressionAttributeValues: {
            ":pk": `WEDDING#${weddingId}`,
            ":prefix": "RULE#",
          },
          ExclusiveStartKey: lastEvaluatedKey,
        }),
      );

      items.push(...(result.Items || []));
      lastEvaluatedKey = result.LastEvaluatedKey;
    } while (lastEvaluatedKey);

    return items;
  }

  async getConstraintsByType(weddingId, constraintType) {
    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: GSI1_NAME,
        KeyConditionExpression: "GSI1PK = :pk AND begins_with(GSI1SK, :prefix)",
        ExpressionAttributeValues: {
          ":pk": `WEDDING#${weddingId}#CONSTRAINTS`,
          ":prefix": `RULE#${constraintType}#`,
        },
      }),
    );

    return result.Items || [];
  }

  async updateConstraint(weddingId, constraintId, updates) {
    const existing = await this.getConstraint(weddingId, constraintId);

    if (!existing) return null;

    const updatedConstraint = {
      ...existing,
      ...updates,
    };

    const oldHash = generateConstraintHash(existing);
    const newHash = generateConstraintHash(updatedConstraint);

    const pk = `WEDDING#${weddingId}`;

    const expressionNames = {};
    const expressionValues = {};
    const updateExpressions = [];

    Object.entries(updates).forEach(([field, value], index) => {
      expressionNames[`#field${index}`] = field;
      expressionValues[`:value${index}`] = value;
      updateExpressions.push(`#field${index} = :value${index}`);
    });

    const transactItems = [];

    if (oldHash !== newHash) {
      transactItems.push(
        {
          Delete: {
            TableName: TABLE_NAME,
            Key: {
              PK: pk,
              SK: `UNIQUE#${oldHash}`,
            },
            ConditionExpression: "attribute_exists(PK)",
          },
        },
        {
          Put: {
            TableName: TABLE_NAME,
            Item: {
              PK: pk,
              SK: `UNIQUE#${newHash}`,
              entityType: "CONSTRAINT_UNIQUENESS",
              constraintId,
              createdAt: new Date().toISOString(),
            },
            ConditionExpression: "attribute_not_exists(PK)",
          },
        },
      );
    }

    if (updateExpressions.length > 0) {
      transactItems.push({
        Update: {
          TableName: TABLE_NAME,
          Key: {
            PK: pk,
            SK: `RULE#${constraintId}`,
          },
          UpdateExpression: `SET ${updateExpressions.join(", ")}`,
          ConditionExpression: "attribute_exists(PK)",
          ExpressionAttributeNames: expressionNames,
          ExpressionAttributeValues: expressionValues,
        },
      });
    }

    if (transactItems.length > 0) {
      await docClient.send(
        new TransactWriteCommand({
          TransactItems: transactItems,
        }),
      );
    }

    return this.getConstraint(weddingId, constraintId);
  }

  async deleteConstraint(weddingId, constraintId) {
    const existing = await this.getConstraint(weddingId, constraintId);

    if (!existing) return null;

    const hash = generateConstraintHash(existing);

    await docClient.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Delete: {
              TableName: TABLE_NAME,
              Key: {
                PK: `WEDDING#${weddingId}`,
                SK: `UNIQUE#${hash}`,
              },
              ConditionExpression: "attribute_exists(PK)",
            },
          },
          {
            Delete: {
              TableName: TABLE_NAME,
              Key: {
                PK: `WEDDING#${weddingId}`,
                SK: `RULE#${constraintId}`,
              },
              ConditionExpression: "attribute_exists(PK)",
            },
          },
        ],
      }),
    );

    return existing;
  }
}

export default new ConstraintRepository();
