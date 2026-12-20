import {
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";

import { docClient } from "../config/dynamodb.js";
import { TABLE_NAME } from "../utils/constants.js";

class WeddingRepository {
  async createWedding(wedding) {
    const item = {
      ...wedding,
      PK: `WEDDING#${wedding.weddingId}`,
      SK: "META",
      entityType: "WEDDING",
      GSI2PK: `USER#${wedding.organizerId}`,
      GSI2SK: `WEDDING#${wedding.createdAt}#${wedding.weddingId}`,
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

  async getWedding(weddingId) {
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: "META",
        },
        ConsistentRead: true,
      }),
    );

    return result.Item || null;
  }

  async getWeddingsByOrganizer(organizerId) {
    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: "GSI2",
        KeyConditionExpression: "GSI2PK = :pk",
        ExpressionAttributeValues: {
          ":pk": `USER#${organizerId}`,
        },
      }),
    );

    return result.Items || [];
  }

  async updateWedding(weddingId, updates) {
    const fields = Object.keys(updates);

    const expressionNames = {};
    const expressionValues = {};

    const updateExpressions = fields.map((field, index) => {
      const name = `#field${index}`;
      const value = `:value${index}`;

      expressionNames[name] = field;
      expressionValues[value] = updates[field];

      return `${name} = ${value}`;
    });

    const result = await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: "META",
        },
        UpdateExpression: `SET ${updateExpressions.join(", ")}`,
        ConditionExpression:
          "attribute_exists(PK) AND entityType = :entityType",
        ExpressionAttributeNames: expressionNames,
        ExpressionAttributeValues: {
          ...expressionValues,
          ":entityType": "WEDDING",
        },
        ReturnValues: "ALL_NEW",
      }),
    );

    return result.Attributes;
  }

  async archiveWedding(weddingId, organizerId) {
    const now = new Date().toISOString();

    const result = await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: "META",
        },
        UpdateExpression:
          "SET deletedAt = :deletedAt, #status = :status, updatedAt = :updatedAt",
        ConditionExpression:
          "attribute_exists(PK) AND organizerId = :organizerId AND attribute_not_exists(deletedAt)",
        ExpressionAttributeNames: {
          "#status": "status",
        },
        ExpressionAttributeValues: {
          ":deletedAt": now,
          ":status": "ARCHIVED",
          ":updatedAt": now,
          ":organizerId": organizerId,
        },
        ReturnValues: "ALL_NEW",
      }),
    );

    return result.Attributes;
  }

  async restoreWedding(weddingId, organizerId) {
    const now = new Date().toISOString();

    const result = await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: "META",
        },
        UpdateExpression:
          "SET #status = :status, updatedAt = :updatedAt REMOVE deletedAt",
        ConditionExpression:
          "attribute_exists(PK) AND organizerId = :organizerId AND attribute_exists(deletedAt)",
        ExpressionAttributeNames: {
          "#status": "status",
        },
        ExpressionAttributeValues: {
          ":status": "PLANNING",
          ":updatedAt": now,
          ":organizerId": organizerId,
        },
        ReturnValues: "ALL_NEW",
      }),
    );

    return result.Attributes;
  }

async getArchivedWeddingsByOrganizer(organizerId) {
  const result = await docClient.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      IndexName: "GSI2",
      KeyConditionExpression: "GSI2PK = :pk",
      FilterExpression: "attribute_exists(deletedAt)",
      ExpressionAttributeValues: {
        ":pk": `USER#${organizerId}`,
      },
    })
  );

  return result.Items || [];
}

}

export default new WeddingRepository();
