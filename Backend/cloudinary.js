require ("dotenv").config();
const cloudinary = require("cloudinary").v2;

// Configuración de almacenamiento en la nube (Cloudinary)
// se usa trim() para eliminar espacios accidentales en cada linea en .env
const cloudName = (process.env.CLOUDYNARY_CLOUD_NAME).trim();
const apiKey = (process.env.CLOUDYNARY_API_KEY).trim();
const apiSecret = (process.env.CLOUDYNARY_API_SECRET).trim(); 

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
});

// Recibe una imagen en formato base64 y la sube a Cloudinary, devolviendo la URL de la imagen
// en la carpeta  "mi_tienda_productos" de Cloudinary y retorna la URL de la imagen subida
async function subirImagenCloudinary(imagenBase64) {
  if(!cloudName || !apiKey || !apiSecret) {
    throw new Error("Faltan las credenciales de Cloudinary en el archivo .env");
  }
 // Detectar si el API secret se copio truncado "..." desde la tabla de cloudinary
  if(apiSecret.endsWith("...")) {
    throw new Error("El API secret de Cloudinary está truncado.");
  }
  const result = await cloudinary.uploader.upload(imagenBase64, {
    folder: "mi_tienda_productos", // Carpeta en Cloudinary donde se guardarán las imágenes
    resource_type: "image", // Tipo de recurso
  });
  return result.secure_url; // Retorna la URL segura de la imagen subida
}

module.exports = { cloudinary,subirImagenCloudinary };