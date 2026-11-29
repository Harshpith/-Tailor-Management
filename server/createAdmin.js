
require("dotenv").config();

const mongoose = require("mongoose");
const readline = require("readline");
const User = require("./models/User");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const ask = (question) =>
  new Promise((resolve) => rl.question(question, resolve));

async function createAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("\n--- Create Admin Account ---\n");

    const name = (await ask("Admin name: ")).trim();
    const email = (await ask("Admin email: ")).trim().toLowerCase();
    const password = await ask("Admin password (minimum 8 characters): ");

    if (!name || !email || password.length < 8) {
      throw new Error("Please provide valid details and a password of at least 8 characters.");
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      throw new Error("An account with this email already exists.");
    }

    const admin = await User.create({
      name,
      email,
      password,
      role: "admin",
      isActive: true,
    });

    console.log("\nAdmin account created successfully!");
    console.log("Name:", admin.name);
    console.log("Email:", admin.email);
    console.log("Role:", admin.role);
  } catch (error) {
    console.error("\nAdmin setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
}

createAdmin();


