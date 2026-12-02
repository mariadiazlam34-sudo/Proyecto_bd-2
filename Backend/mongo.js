require("dotenv").config();
const mongoose = require("mongoose");

// 1. configuración de la conexión a mongoDB
//En desarrollo local (Mongo compass) usa  127.0.01:27017, en producción (Atlas) usa la URL de conexión que te da Atlas

const mongoURI = process.env.mongoURI ||
  "mongodb://127.0.0.1:27017/tienda_nosql";
mongoose
    .connect(mongoURI)
    .then(() => {
        const modo = process.env.mongoURI ? "MongoDB Atlas" : "MongoDB Local";
        console.log(`Conexion exitosa con la BD de Nosql ${modo}`);
    })
    .catch((error) => {
        console.error("Error al conectar con la BD de Nosql", error);
    });

//2 .Definir el esquema de la colección de resenas
const resenaSchema = new mongoose.Schema({
    producto:{
        type: String,
        required: true,
        trim: true
    },
    cliente:{
        type: String,
        required: true,
        trim: true
    },
    calificacion:{
        type: Number,
        required: true,
        min: 1,
        max: 5
    },
    comentario:{
        type: String,
        required: true,
        trim: true
    },
    etiquetas:{
        type: [String],
        default: []
    },
    detalles:{
        pros: { type: String, default: "",trim: true },
        contras: { type: String, default: "",trim: true}     
    },
    fecha:{
        type: Date,
        default: Date.now
    }
});

//creamos el modelo de la colección de resenas
const Resena = mongoose.model("Resena", resenaSchema);

module.exports = Resena;