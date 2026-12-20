
import "dotenv/config";
import { DescribeTableCommand } from "@aws-sdk/client-dynamodb";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";

const client = new DynamoDBClient({
  region: process.env.AWS_REGION,
});

try {
  const result = await client.send(
    new DescribeTableCommand({
      TableName: process.env.DYNAMODB_TABLE,
    })
  );

  console.log("DynamoDB connected successfully!");
  console.log("Table:", result.Table.TableName);
  console.log("Status:", result.Table.TableStatus);
} catch (error) {
  console.error("DynamoDB connection failed:", error);
}
