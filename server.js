const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));

// DB
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "ventasuwu"
});

// HOME
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/index.html");
});

/* =======================
   PRODUCTOS
======================= */
app.get("/productos", async (req, res) => {
  try {
    const [rows] = await db.promise().query(`
      SELECT 
        p.id_producto,
        p.descripcion,
        p.descripcion_larga,
        p.precio,
        p.stock,
        p.imagen,
        c.descripcion AS categoria
      FROM producto p
      LEFT JOIN categoria c ON p.id_categoria = c.id_categoria
    `);

    res.json(rows);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Error productos" });
  }
});

/* =======================
   LEMON (QR dinámico)
======================= */
app.post("/crear-cobro", async (req, res) => {
  const { total } = req.body;

  try {
    const resp = await fetch("https://api.lemon.cash/v1/checkout", {
      method: "POST",
      headers: {
        "Authorization": "Bearer TU_API_KEY", // 🔴 PON TU API REAL
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        amount: Number(total),
        currency: "ARS", // ⚠️ CAMBIO IMPORTANTE
        description: "Compra FreshStock"
      })
    });

    const text = await resp.text();

    console.log("STATUS:", resp.status);
    console.log("RAW:", text);

    let data;
    try { data = JSON.parse(text); } catch { data = {}; }

    console.log("PARSED:", data);

    // ✅ SI FUNCIONA
    if (data && data.qr) {
      return res.json({
        qr: data.qr,
        link: data.link || "#"
      });
    }

    // ⚠️ fallback
    return res.json({
      qr: "/uploads/yape.png",
      link: "#"
    });

  } catch (error) {
    console.log("ERROR:", error);

    return res.json({
      qr: "/uploads/yape.png",
      link: "#"
    });
  }
});

/* =======================
   PAGAR (guardar venta)
======================= */
app.post("/pagar", async (req, res) => {
  const { carrito } = req.body;
  const conn = db.promise();

  try {
    const [venta] = await conn.query(
      "INSERT INTO ventas (id_cliente) VALUES (1)"
    );

    const idVenta = venta.insertId;

    for (let item of carrito) {
      await conn.query(
        "INSERT INTO detalle_venta (cantidad, id_producto, id_venta) VALUES (?, ?, ?)",
        [item.cantidad, item.id_producto, idVenta]
      );

      await conn.query(
        "UPDATE producto SET stock = stock - ? WHERE id_producto = ?",
        [item.cantidad, item.id_producto]
      );
    }

    res.json({ estado: "ok" });

  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Error venta" });
  }
});

app.listen(3000, () => {
  console.log("Servidor en http://localhost:3000");
});