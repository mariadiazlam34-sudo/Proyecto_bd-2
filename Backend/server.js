require("dotenv").config();
const express = require("express");
const cors = require("cors");
const conexion = require("./db"); // Importamos la conexión creada en db.js
const Resena = require("./mongo"); // Importamos el modelo de reseñas de mongo.js
const {subirImagenCloudinary} = require("./cloudinary"); // Servicio de imagenes en Cloudinary

const app = express();

// Middlewares globales
app.use(cors()); // Permitir peticiones desde el frontend

// Aplicamos el límite a 10 MB para el envío de imágenes en Base64 hacia Cloudinary
app.use(express.json({limit: "10 mb"})); // Habilitar la lectura de datos en formato JSON en el cuerpo (req.body)

// Verificar al iniciar que la tabla 'productos' en MySQL tenga la columna imagen_url
conexion.query("SHOW COLUMNS FROM productos LIKE 'imagen_url'",
  (err, resultados) => {
    if (!err && Array.isArray(resultados) && resultados.length === 0) {
      conexion.query(
        "ALTER TABLE productos ADD COLUMN imagen_url VARCHAR(500) DEFAULT NULL",
        (errAlter) => {
          if (!errAlter) {
            console.log("Columna 'imagen_url' verificada/agregada en la tabla 'productos'");
          }
        }
      );
    }
  });

// Ruta de prueba
app.get("/", (req, res) => {
  res.send("Servidor funcionando correctamente");
});

// 1. Obtener todos los productos (READ)
app.get("/productos", (req, res) => {
  const sql = "SELECT * FROM productos";

  conexion.query(sql, (error, resultados) => {
    if (error) {
      console.error("Error al consultar:", error);
      return res.status(500).json({ mensaje: "Error al consultar los productos" });
    }
    // Retornamos el array de productos como JSON al cliente
    res.json(resultados);
  });
});

// 2. Crear un nuevo producto (CREATE)
app.post("/productos", async (req, res) => {
  try {
  const { nombre, precio, stock,imagenBase64,imagen_url } = req.body;
  let urlImagenFinal = imagen_url||null; // Inicializamos la variable para la URL de la imagen

  // Si el usuario selecciono una imagen en base64, la subimos a cloudinary y obtenemos la URL
  if (imagenBase64) {
   urlImagenFinal = await subirImagenCloudinary(imagenBase64);
  }

  const sql = "INSERT INTO productos (nombre, precio, stock,imagen_url) VALUES (?, ?, ?, ?)";

  conexion.query(sql, [nombre, precio, stock,urlImagenFinal], (error, resultado) => {
    if (error) {
      console.error("Error al insertar:", error);
      return res.status(500).json({ mensaje: "Error al crear el producto" });
    }
    res.status(201).json({ 
      mensaje: "Producto creado correctamente", 
      id: resultado.insertId 
    });
  });
  } catch (error) {
    console.error("Error al subir la imagen a Cloudinary:", error.message);
      return res.status(500).json({ 
        mensaje:error.message|| "Error al subir la imagen a Cloudinary" 
      });
    }
});

// 3. Actualizar un producto existente (UPDATE)
app.put("/productos/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const { nombre, precio, stock, imagenBase64, imagen_url } = req.body;
    let urlImagenFinal = imagen_url || null;

    // Si el usuario escogió una nueva imagen al editar, la subimos a Cloudinary y reemplazamos el enlace
    if (imagenBase64) {
      urlImagenFinal = await subirImagenCloudinary(imagenBase64)
    }

    const sql = "UPDATE productos SET nombre = ?, precio = ?, stock = ?, imagen_url = COALESCE(?, imagen_url) WHERE id = ?";
    const valores = [nombre, precio, stock, urlImagenFinal, id];

    conexion.query(sql, valores, (error, resultado) => {
      if (error) {
        console.error("Error al actualizar:", error);
        return res.status(500).json({ mensaje: "Error al actualizar el producto" });
      }
      res.json({ 
        mensaje: "Producto actualizado correctamente", 
        imagen_url: urlImagenFinal,
      });
    });
  } catch (error) {
      console.error("Error a actualizar producto o imagen", error.message);
        res.status(500).json({
        mensaje: error.message || "Error al actualizar la imagen en Cloudinary"
      })
    }
});

// 4. Eliminar un producto (DELETE)
app.delete("/productos/:id", (req, res) => {
  const id = req.params.id;
  const sql = "DELETE FROM productos WHERE id = ?";

  conexion.query(sql, [id], (error, resultado) => {
    if (error) {
      console.error("Error al eliminar:", error);
      return res.status(500).json({ mensaje: "Error al eliminar el producto" });
    }
    res.json({ mensaje: "Producto eliminado correctamente" });
  });
});
// 5. Obtener todos los mensajes (READ)
app.get("/mensajes", (req, res) => {
    const sql = "SELECT * FROM mensaje ORDER BY id DESC";

    conexion.query(sql, (error, resultados) => {
        if (error) {
            console.error("Error al consultar mensajes:", error);
            return res.status(500).json({ mensaje: "Error al consultar los mensajes" });
        }

        res.json(resultados);
    });
});

// 6. Crear un nuevo mensaje (CREATE)
app.post("/mensajes", (req, res) => {
    const { nombre, correo, mensaje } = req.body;

    if (!nombre || !correo || !mensaje) {
        return res.status(400).json({ mensaje: "Todos los campos son obligatorios" });
    }

    const sql = "INSERT INTO mensaje (nombre_completo, correo, asunto) VALUES (?, ?, ?)";
    const valores = [nombre, correo, mensaje];

    conexion.query(sql, valores, (error, resultado) => {
        if (error) {
            console.error("Error al guardar mensaje:", error);

            if (error.code === "ER_DUP_ENTRY") {
                return res.status(409).json({ mensaje: "Este correo ya está registrado." });
            }

            return res.status(500).json({ mensaje: "Error al guardar el mensaje" });
        }

        res.status(201).json({
            mensaje: "Mensaje guardado correctamente",
            id: resultado.insertId
        });
    });
});

// 7. Eliminar un mensaje (DELETE)
app.delete("/mensajes/:id", (req, res) => {
    const id = req.params.id;
    const sql = "DELETE FROM mensaje WHERE id = ?";

    conexion.query(sql, [id], (error, resultado) => {
        if (error) {
            console.error("Error al eliminar mensaje:", error);
            return res.status(500).json({ mensaje: "Error al eliminar el mensaje de contacto" });
        }
        res.json({ mensaje: "Mensaje eliminado correctamente" });
    });
});

// ====================================================
// RUTAS DE RESEÑAS DE PRODUCTOS (MONGODB - NoSQL)
// ====================================================

// 8. Obtener todas las reseñas (READ)

app.get("/resenas", async (req, res) => {
  try {
    const resenas = await Resena.find().sort({ fecha: -1 });
    res.json(resenas);
  } catch (error) {
    console.error("Error al consultar reseñas", error);
    res.status(500).json({ mensaje: "Error al consultar las reseñas" });
  }
});

// 9. Crear una nueva reseña (CREATE)

app.post("/resenas", async (req, res) => {
  try {
    const { producto, cliente, calificacion, comentario, etiquetas, detalles } = req.body;

    if (!producto || !cliente || !calificacion || !comentario) {
      return res
        .status(400)
        .json({ mensaje: "Producto, cliente, calificación y comentario son obligatorios" }); 
    } 
    const nuevaResena = new Resena({
      producto,
      cliente,
      calificacion: number(calificacion),
      comentario,
      etiquetas: {
        pros: detalles?.pros || "",
        contras: detalles?.contras || "",
      },
    });
    const resenaGuardada = await nuevaResena.save();
    res.status(201).json(resenaGuardada);
  } catch (error) {
    console.error("Error al crear reseña", error);
    res.status(500).json({ mensaje: "Error al crear la reseña" });
  }
});
//10 Actualizar una reseña existente (UPDATE)
app.put("/resenas/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const{producto,cliente,calificacion,comentario,etiquetas,detalles}=req.body;

    const resenaActualizada = await Resena.findByIdAndUpdate(
      id,
      {
        producto,
        cliente,
        calificacion: Number(calificacion),
        comentario,
        etiquetas: Array.isArray(etiquetas) ? etiquetas : [],
        detalles: {
          pros: detalles?.pros || "",
          contras: detalles?.contras || "",
        },
      },
      { new: true, runValidators: true }
    );
    if (!resenaActualizada) {
      return res.status(404).json({ mensaje: "Reseña no encontrada" });
    }
    res.json(resenaActualizada);
  } catch (error) {
    console.error("Error al actualizar reseña", error);
    res.status(500).json({ mensaje: "Error al actualizar la reseña" });
  }
});

// 11. Eliminar una reseña existente (DELETE)

app.delete("/resenas/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const resenaEliminada = await Resena.findByIdAndDelete(id);
    if (!resenaEliminada) {
      return res.status(404).json({ mensaje: "Reseña no encontrada" });
    }
    res.json({ mensaje: "Reseña eliminada correctamente" });
  } catch (error) {
    console.error("Error al eliminar reseña", error);
    res.status(500).json({ mensaje: "Error al eliminar la reseña" });
  }
});

// Iniciar servidor en el puerto 3000
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(` Servidor ejecutándose en http://localhost:${PORT}`);
});




