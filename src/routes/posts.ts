import { Router } from "express";
import { pool } from "../database";
import { PostWithUser } from "../interfaces";

const router = Router();

router.get("/", async (req, res) => {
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

export default router;
