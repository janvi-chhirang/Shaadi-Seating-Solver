
import "dotenv/config";

import {
  PutCommand,
  QueryCommand,
  GetCommand,
} from "@aws-sdk/lib-dynamodb";

import { docClient } from "../config/dynamodb.js";
import { TABLE_NAME } from "../utils/constants.js";
import { generateConstraintHash } from "../utils/constraint.utils.js";

const WEDDING_ID = process.argv[2];

if (!WEDDING_ID || !WEDDING_ID.trim()) {
  console.error(
    "Usage: node src/scripts/migrate-constraint-markers.js <weddingId>"
  );
  process.exit(1);
}

async function getAllConstraints(weddingId) {
  const constraints = [];
  let lastEvaluatedKey;

  do {
    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression:
          "PK = :pk AND begins_with(SK, :prefix)",
        ExpressionAttributeValues: {
          ":pk": `WEDDING#${weddingId}`,
          ":prefix": "RULE#",
        },
        ExclusiveStartKey: lastEvaluatedKey,
      })
    );

    constraints.push(...(result.Items || []));
    lastEvaluatedKey = result.LastEvaluatedKey;
  } while (lastEvaluatedKey);

  return constraints;
}

async function migrateConstraintMarkers() {
  console.log(`Starting migration for wedding: ${WEDDING_ID}`);

  try {
    const constraints = await getAllConstraints(WEDDING_ID);

    console.log(`Found ${constraints.length} constraints`);

    const seenHashes = new Map();

    // Detect duplicates before writing anything.
    for (const constraint of constraints) {
      const hash = generateConstraintHash(constraint);

      if (seenHashes.has(hash)) {
        throw new Error(
          `Duplicate constraints detected: ${seenHashes.get(hash)} and ${constraint.constraintId}. Resolve them before migration.`
        );
      }

      seenHashes.set(hash, constraint.constraintId);
    }

    let createdCount = 0;
    let skippedCount = 0;

    for (const constraint of constraints) {
      const hash = generateConstraintHash(constraint);

      const markerKey = {
        PK: `WEDDING#${WEDDING_ID}`,
        SK: `UNIQUE#${hash}`,
      };

      const existingMarker = await docClient.send(
        new GetCommand({
          TableName: TABLE_NAME,
          Key: markerKey,
          ConsistentRead: true,
        })
      );

      if (existingMarker.Item) {
        if (
          existingMarker.Item.entityType !== "CONSTRAINT_UNIQUENESS" ||
          existingMarker.Item.constraintId !== constraint.constraintId
        ) {
          throw new Error(
            `Marker conflict for constraint ${constraint.constraintId}`
          );
        }

        console.log(`Already migrated: ${constraint.constraintId}`);
        skippedCount++;
        continue;
      }

      await docClient.send(
        new PutCommand({
          TableName: TABLE_NAME,
          Item: {
            ...markerKey,
            entityType: "CONSTRAINT_UNIQUENESS",
            constraintId: constraint.constraintId,
            createdAt: new Date().toISOString(),
          },
          ConditionExpression: "attribute_not_exists(PK)",
        })
      );

      console.log(`Migrated: ${constraint.constraintId}`);
      createdCount++;
    }

    console.log("\nMigration completed!");
    console.log(`Created markers: ${createdCount}`);
    console.log(`Skipped markers: ${skippedCount}`);
    console.log(`Total constraints: ${constraints.length}`);
  } catch (error) {
    console.error("\nMigration failed:", error.message);
    process.exitCode = 1;
  }
}

migrateConstraintMarkers();
