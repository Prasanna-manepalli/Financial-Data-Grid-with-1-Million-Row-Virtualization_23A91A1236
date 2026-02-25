import fs from "fs";
import path from "path";

interface Transaction {
  id: number;
  date: string;
  merchant: string;
  category: string;
  amount: number;
  status: "Completed" | "Pending" | "Failed";
  description: string;
}

// ⚠️ TEMPORARY: Use 100,000 for stable testing
// Later we change back to 1_000_000
const TOTAL_RECORDS = 100_000;

const merchants = [
  "TechCorp",
  "Amazon",
  "Flipkart",
  "Walmart",
  "Apple",
  "Google",
  "Microsoft",
  "Tesla",
  "Infosys",
  "TCS",
];

const categories = [
  "Electronics",
  "Groceries",
  "Travel",
  "Food",
  "Entertainment",
  "Health",
  "Finance",
];

const statuses: Transaction["status"][] = [
  "Completed",
  "Pending",
  "Failed",
];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateTransaction(id: number): Transaction {
  return {
    id,
    date: new Date(
      Date.now() - Math.floor(Math.random() * 10000000000)
    ).toISOString(),
    merchant: randomItem(merchants),
    category: randomItem(categories),
    amount: parseFloat((Math.random() * 10000).toFixed(2)),
    status: randomItem(statuses),
    description: `Transaction ${id}`,
  };
}

function generateData() {
  console.log(`Generating ${TOTAL_RECORDS} records...`);

  const outputPath = path.resolve(process.cwd(), "public/transactions.json");

  const stream = fs.createWriteStream(outputPath);

  stream.write("[");

  for (let i = 1; i <= TOTAL_RECORDS; i++) {
    const transaction = generateTransaction(i);
    stream.write(JSON.stringify(transaction));

    if (i !== TOTAL_RECORDS) {
      stream.write(",");
    }

    if (i % 10000 === 0) {
      console.log(`Generated ${i} records...`);
    }
  }

  stream.write("]");
  stream.end();

  console.log("✅ transactions.json created successfully!");
}

generateData();