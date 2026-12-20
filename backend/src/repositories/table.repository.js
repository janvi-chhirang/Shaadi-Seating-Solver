import {
  PutCommand,
  GetCommand,
  QueryCommand,
  UpdateCommand,
  DeleteCommand,
} from "@aws-sdk/lib-dynamodb";

import { docClient } from "../config/dynamodb.js";
import { TABLE_NAME } from "../utils/constants.js";

class TableRepository {
  // Create a table
  async createTable(table) {
    const item = {
      PK: `WEDDING#${table.weddingId}`,
      SK: `TABLE#${table.tableId}`,
      entityType: "TABLE",
      ...table,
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

  // Get one table
  async getTable(weddingId, tableId) {
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: `TABLE#${tableId}`,
        },
      }),
    );

    return result.Item || null;
  }

  // Get all tables of a wedding

  async getTablesByWedding(weddingId) {
    const items = [];
    let lastEvaluatedKey;

    do {
      const result = await docClient.send(
        new QueryCommand({
          TableName: TABLE_NAME,
          KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
          ExpressionAttributeValues: {
            ":pk": `WEDDING#${weddingId}`,
            ":sk": "TABLE#",
          },
          ExclusiveStartKey: lastEvaluatedKey,
        }),
      );

      items.push(...(result.Items || []));
      lastEvaluatedKey = result.LastEvaluatedKey;
    } while (lastEvaluatedKey);

    return items;
  }

  // Update table details
  async updateTable(weddingId, tableId, updates) {
    const allowedFields = ["tableNumber", "capacity", "zone", "accessible"];

    const fields = Object.keys(updates).filter((field) =>
      allowedFields.includes(field),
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

    const result = await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: `TABLE#${tableId}`,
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

  // Delete a table
  async deleteTable(weddingId, tableId) {
    const result = await docClient.send(
      new DeleteCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `WEDDING#${weddingId}`,
          SK: `TABLE#${tableId}`,
        },
        ConditionExpression: "attribute_exists(PK)",
        ReturnValues: "ALL_OLD",
      }),
    );

    return result.Attributes;
  }
}

export default new TableRepository();
