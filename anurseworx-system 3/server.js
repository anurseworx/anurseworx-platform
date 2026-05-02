const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const multer = require("multer");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");

const app = express();
app.use(express.json());
app.use(express.static("public"));

const db = new sqlite3.Database("./database.db");

const storage = multer.diskStorage({
  destination: "./uploads",
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname)
});
const upload = multer({ storage });

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    name TEXT,
    email TEXT UNIQUE,
    password TEXT,
    role TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY,
    name TEXT,
    email TEXT,
    position TEXT,
    resume TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS timesheets (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    hours REAL,
    week TEXT
  )`);
});

app.post("/register", async (req, res) => {
  const { name, email, password, role } = req.body;
  const hash = await bcrypt.hash(password, 10);

  db.run(
    `INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`,
    [name, email, hash, role],
    function (err) {
      if (err) return res.send(err);
      res.send("User created");
    }
  );
});

app.post("/login", (req, res) => {
  const { email, password } = req.body;

  db.get(`SELECT * FROM users WHERE email = ?`, [email], async (err, user) => {
    if (!user) return res.send("User not found");

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.send("Wrong password");

    const token = jwt.sign({ id: user.id, role: user.role }, "secret");
    res.json({ token });
  });
});

app.post("/apply", upload.single("resume"), (req, res) => {
  const { name, email, position } = req.body;
  const resume = req.file.filename;

  db.run(
    `INSERT INTO applications (name, email, position, resume)
     VALUES (?, ?, ?, ?)`,
    [name, email, position, resume],
    () => res.send("Application submitted")
  );
});

app.post("/timesheet", (req, res) => {
  const { user_id, hours, week } = req.body;

  db.run(
    `INSERT INTO timesheets (user_id, hours, week)
     VALUES (?, ?, ?)`,
    [user_id, hours, week],
    () => res.send("Timesheet submitted")
  );
});

app.listen(3000, () => console.log("Server running on port 3000"));
