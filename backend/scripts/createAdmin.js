require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");

const Admin = require("../models/Admin");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const askQuestion = (question) => {
    return new Promise((resolve) => {
        rl.question(question, resolve);
    });
};

const createAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URL);

        console.log("MongoDB connected successfully!");

        const username = (
            await askQuestion("Enter admin username: ")
        ).trim().toLowerCase();

        const email = (
            await askQuestion("Enter admin email: ")
        ).trim().toLowerCase();

        const password = await askQuestion("Enter admin password: ");

        if (!username || !email || !password) {
            throw new Error("All fields are required.");
        }

        if (password.length < 8) {
            throw new Error("Password must contain at least 8 characters.");
        }

        const existingAdmin = await Admin.findOne({
            $or: [
                { username },
                { email }
            ]
        });

        if (existingAdmin) {
            throw new Error("An admin with this username or email already exists.");
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const newAdmin = await Admin.create({
               username,
               email,
               password: hashedPassword
               });

             console.log("Admin account created successfully!");
             console.log("Database:", mongoose.connection.name);
             console.log("Collection:", Admin.collection.name);
             console.log("Admin ID:", newAdmin._id);

    } catch (error) {
        console.error("Admin creation failed:", error.message);

    } finally {
        rl.close();
        await mongoose.disconnect();
    }
};

createAdmin();