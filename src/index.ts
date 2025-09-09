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

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
