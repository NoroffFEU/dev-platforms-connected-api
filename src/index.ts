import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { pool } from "./database";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cors());

interface User {
  id: number;
  username: string;
  email: string;
}

app.get("/users", async (req, res) => {
  try {
    const [rows] = await pool.execute("select * from users");
    const users = rows as User[];
    res.json(users);
  } catch (error) {
    console.error("Error", error);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

app.get("/users/:id", async (req, res) => {
  try {
    const userId = Number(req.params.id);

    if (isNaN(userId)) {
      return res.status(400).json({ error: "Invalid user id" });
    }

    const [rows] = await pool.execute("select * from users where id = ?", [
      userId,
    ]);
    const users = rows as User[];

    if (users.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(users[0]);
  } catch (error) {
    console.error("Error", error);
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
