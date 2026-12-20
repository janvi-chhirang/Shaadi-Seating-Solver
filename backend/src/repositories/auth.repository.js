
import {
  GetCommand,
  PutCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";

import { docClient } from "../config/dynamodb.js";
import { TABLE_NAME } from "../utils/constants.js";

class AuthRepository {
  async getOrganizerByEmail(email) {
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `ORGANIZER#${email}`,
          SK: "PROFILE",
        },
      })
    );

    return result.Item || null;
  }

  async createOrganizer(organizer) {
    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: {
          PK: `ORGANIZER#${organizer.email}`,
          SK: "PROFILE",
          entityType: "ORGANIZER",
          ...organizer,
        },
        ConditionExpression: "attribute_not_exists(PK)",
      })
    );

    return organizer;
  }

  async savePasswordResetToken(email, tokenHash, expiresAt) {
    await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `ORGANIZER#${email}`,
          SK: "PROFILE",
        },
        UpdateExpression:
          "SET passwordResetTokenHash = :hash, passwordResetTokenExpiresAt = :expires",
        ConditionExpression: "attribute_exists(PK)",
        ExpressionAttributeValues: {
          ":hash": tokenHash,
          ":expires": expiresAt,
        },
      })
    );
  }

  async resetOrganizerPassword(email, tokenHash, passwordHash) {
    const now = Math.floor(Date.now() / 1000);

    await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `ORGANIZER#${email}`,
          SK: "PROFILE",
        },
        UpdateExpression:
          "SET passwordHash = :password REMOVE passwordResetTokenHash, passwordResetTokenExpiresAt",
        ConditionExpression:
          "passwordResetTokenHash = :token AND passwordResetTokenExpiresAt > :now",
        ExpressionAttributeValues: {
          ":password": passwordHash,
          ":token": tokenHash,
          ":now": now,
        },
      })
    );
  }
}

export default new AuthRepository();

