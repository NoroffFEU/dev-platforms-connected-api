import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { pool } from "./database";
import { ResultSetHeader } from "mysql2";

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

interface Post {
  id: number;
  title: string;
  content: string;
  user_id: number;
  created_at: string;
}

interface PostWithUser extends Post {
  username: string;
  email: string;
}

app.get("/users", async (req, res) => {
  // users?page=1&limit=10

  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;

  const offset = (page - 1) * limit;

  console.log("page ", page);
  console.log("limit ", limit);
  console.log("offset ", offset);

  try {
    const [rows] = await pool.execute("select * from users limit ? offset ?", [
      limit.toString(),
      offset.toString(),
    ]);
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

app.post("/users", async (req, res) => {
  const { username, email } = req.body;

  if (!username || !email) {
    return res.status(400).json({ error: "Username and email are required" });
  }

  try {
    const [result]: [ResultSetHeader, any] = await pool.execute(
      "insert into users (username, email) values (?, ?)",
      [username, email]
    );

    const user: User = { id: result.insertId, username, email };

    res.status(201).json(user);
  } catch (error) {
    console.error("Error", error);
    res.status(500).json({ error: "Failed to create user" });
  }
});

app.put("/users/:id", async (req, res) => {
  const userId = Number(req.params.id);
  const { username, email } = req.body;

  if (isNaN(userId)) {
    return res.status(400).json({ error: "Invalid user ID" });
  }

  if (!username || !email) {
    return res.status(400).json({ error: "Username and email are required" });
  }

  try {
    const [result]: [ResultSetHeader, any] = await pool.execute(
      "update users set username = ?, email = ? where id = ?",
      [username, email, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    const user: User = { id: userId, username, email };

    res.json(user);
  } catch (error) {
    console.error("Error", error);
    res.status(500).json({ error: "Failed to update user" });
  }
});

app.patch("/users/:id", async (req, res) => {
  const userId = Number(req.params.id);
  const { username, email } = req.body;

  if (isNaN(userId)) {
    return res.status(400).json({ error: "Invalid user ID" });
  }

  if (!username && !email) {
    return res
      .status(400)
      .json({ error: "At least one of username or email is required" });
  }

  const fieldsToUpdate = [];
  const values = [];

  if (username) {
    fieldsToUpdate.push("username = ?");
    values.push(username);
  }

  if (email) {
    fieldsToUpdate.push("email = ?");
    values.push(email);
  }

  values.push(userId);

  try {
    const query = `update users set ${fieldsToUpdate.join(", ")} where id = ?`;

    const [result]: [ResultSetHeader, any] = await pool.execute(query, values);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    const [rows] = await pool.execute("select * from users where id = ?", [
      userId,
    ]);

    const users = rows as User[];
    const user = users[0];

    res.json(user);
  } catch (error) {
    console.error("Error", error);
    res.status(500).json({ error: "Failed to update user" });
  }
});

app.delete("/users/:id", async (req, res) => {
  const userId = Number(req.params.id);

  if (isNaN(userId)) {
    return res.status(400).json({ error: "Invalid user ID" });
  }

  try {
    const [result]: [ResultSetHeader, any] = await pool.execute(
      "delete from users where id = ?",
      [userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.status(204).send();
  } catch (error) {
    console.error("Error", error);
    res.status(500).json({ error: "Failed to delete user" });
  }
});

app.get("/posts", async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      select posts.title, posts.content, posts.id, posts.created_at, users.username, users.email
      from posts
      inner join users on posts.user_id = users.id
      order by posts.created_at desc
      `);

    const posts = rows as PostWithUser[];

    res.json(posts);
  } catch (error) {
    console.error("Error", error);
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

app.get("/users/:id/posts", async (req, res) => {
  try {
    const userId = Number(req.params.id);

    if (isNaN(userId)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    const [rows] = await pool.execute(
      `
      select posts.title, posts.content, posts.id, posts.created_at
      from posts
      where posts.user_id = ?
      order by posts.created_at desc
      `,
      [userId]
    );

    const posts = rows as Post[];

    res.json(posts);
  } catch (error) {
    console.error("Error", error);
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

app.get("/users/:id/posts-with-user", async (req, res) => {
  try {
    const userId = Number(req.params.id);

    if (isNaN(userId)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    const [rows] = await pool.execute(
      `
      select posts.title, posts.content, posts.id, posts.created_at, users.username, users.email
      from posts
      inner join users on posts.user_id = users.id
      where users.id = ?
      order by posts.created_at desc
      `,
      [userId]
    );

    const posts = rows as PostWithUser[];

    res.json(posts);
  } catch (error) {
    console.error("Error", error);
    res.status(500).json({ error: "Failed to fetch posts" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
