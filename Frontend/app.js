const API_URL =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1" ||
  window.location.protocol === "file:"
    ? "http://localhost:3000"
    : "https://proyecto-bd-2-sjil.onrender.com";

// ==========================================
// ELEMENTOS DEL DOM
// ==========================================
const listaProductos = document.getElementById("listaProductos");
const formulario = document.getElementById("formularioProducto");
const productoId = document.getElementById("productoId");
const imagenUrlActualInput = document.getElementById("imagenUrlActual");
const nombreInput = document.getElementById("nombre");
const precioInput = document.getElementById("precio");
const stockInput = document.getElementById("stock");
const imagenArchivoInput = document.getElementById("imagenArchivo");
const contenedorVistaPrevia = document.getElementById("contenedorVistaPrevia");
const vistaPreviaImagen = document.getElementById("vistaPreviaImagen");
const textoVistaPrevia = document.getElementById("textoVistaPrevia");
const btnGuardar = document.getElementById("btnGuardar");
const btnCancelar = document.getElementById("btnCancelar");
const tituloFormulario = document.getElementById("tituloFormulario");
const formContacto = document.getElementById("formularioContacto");
const listaMensajes = document.getElementById("listaMensajes");
const btnRecargarMensajes = document.getElementById("btnRecargarMensajes");

// Productos en memoria para cargarlos fácilmente al editar
let productosMemoria = [];

// Imagen por defecto cuando un producto no tiene imagen
const IMAGEN_POR_DEFECTO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="250" height="175" viewBox="0 0 250 175">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ee70fa"/>
      <stop offset="100%" stop-color="#811e8a"/>
    </linearGradient>
  </defs>
  <rect width="250" height="175" fill="url(#bg)"/>
  <rect x="84" y="44" width="82" height="56" rx="6" fill="none" stroke="#25031d" stroke-width="2.5"/>
  <line x1="109" y1="112" x2="141" y2="112" stroke="#25031d" stroke-width="2.5" stroke-linecap="round"/>
  <line x1="125" y1="100" x2="125" y2="112" stroke="#25031d" stroke-width="2.5"/>
  <text x="125" y="137" font-family="Arial, sans-serif" font-size="9.5" fill="#25031d" text-anchor="middle">
    MiTienda Tech — Sin imagen
  </text>
</svg>
  `);

// Convertir un archivo a Base64
function convertirArchivoABase64(archivo) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(lector.result);
    lector.onerror = (error) => reject(error);
    lector.readAsDataURL(archivo);
  });
}

// Vista previa al elegir una imagen
if (imagenArchivoInput && vistaPreviaImagen && contenedorVistaPrevia) {
  imagenArchivoInput.addEventListener("change", async (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;

    const base64 = await convertirArchivoABase64(archivo);
    vistaPreviaImagen.src = base64;
    if (textoVistaPrevia) textoVistaPrevia.textContent = "Imagen seleccionada";
    contenedorVistaPrevia.style.display = "flex";
  });
}

// ==========================================
// PRODUCTOS  (rutas: /productos)
// ==========================================

// 1. Consultar productos (READ - GET /productos)
async function cargarProductos() {
  if (!listaProductos) return;

  try {
    const respuesta = await fetch(`${API_URL}/productos`);
    const productos = await respuesta.json();
    productosMemoria = Array.isArray(productos) ? productos : [];

    listaProductos.innerHTML = "";

    if (productosMemoria.length === 0) {
      listaProductos.innerHTML = "<p style='color: #64748b;'>No hay productos registrados.</p>";
      return;
    }

    productosMemoria.forEach((producto) => {
      const elemento = document.createElement("div");
      elemento.classList.add("producto");

      const urlFoto = producto.imagen_url ? producto.imagen_url : IMAGEN_POR_DEFECTO;

      elemento.innerHTML = `
        <div class="producto-imagen-box">
          <img src="${urlFoto}" alt="${producto.nombre}" class="producto-img" />
        </div>
        <div class="producto-cuerpo">
          <div>
            <h3>${producto.nombre}</h3>
            <p class="producto-precio">Precio: $${producto.precio}</p>
            <p>Stock: ${producto.stock} unidades</p>
          </div>
          <div class="acciones">
            <button class="btn-editar" onclick="cargarEnFormulario(${producto.id})">Editar</button>
            <button class="btn-eliminar" onclick="eliminarProducto(${producto.id})">Eliminar</button>
          </div>
        </div>
      `;

      listaProductos.appendChild(elemento);
    });
  } catch (error) {
    console.error("Error al cargar productos:", error);
    listaProductos.innerHTML =
      "<p style='color: #dc2626;'>Error al conectar con el servidor para obtener los productos.</p>";
  }
}

// 2. Cargar producto en el formulario para editar
function cargarEnFormulario(id) {
  const producto = productosMemoria.find((p) => p.id === id);
  if (!producto) return;

  productoId.value = producto.id;
  nombreInput.value = producto.nombre;
  precioInput.value = producto.precio;
  stockInput.value = producto.stock;
  imagenUrlActualInput.value = producto.imagen_url || "";
  if (imagenArchivoInput) imagenArchivoInput.value = "";

  if (producto.imagen_url && contenedorVistaPrevia) {
    vistaPreviaImagen.src = producto.imagen_url;
    textoVistaPrevia.textContent = "Imagen actual (elige otra si deseas cambiarla)";
    contenedorVistaPrevia.style.display = "flex";
  } else if (contenedorVistaPrevia) {
    contenedorVistaPrevia.style.display = "none";
  }

  tituloFormulario.textContent = "Editar Producto";
  btnGuardar.textContent = "Actualizar Producto";
  btnCancelar.style.display = "block";
  nombreInput.focus();
}

// Cancelar edición
function cancelarEdicion() {
  if (!formulario) return;
  formulario.reset();
  productoId.value = "";

  if (imagenUrlActualInput) imagenUrlActualInput.value = "";
  if (contenedorVistaPrevia) contenedorVistaPrevia.style.display = "none";
  tituloFormulario.textContent = "Registrar Producto";
  btnGuardar.textContent = "Guardar Producto";
  btnCancelar.style.display = "none";
}

if (btnCancelar && formulario) {
  btnCancelar.addEventListener("click", cancelarEdicion);
}

// 3. Guardar o actualizar producto (POST /productos  |  PUT /productos/:id)
if (formulario) {
  formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = productoId.value;
    const nombre = nombreInput.value.trim();
    const precio = precioInput.value;
    const stock = stockInput.value;
    const imagen_url = imagenUrlActualInput ? imagenUrlActualInput.value : null;
    const archivoSeleccionado = imagenArchivoInput?.files[0];

    const textoOriginalBoton = btnGuardar.textContent;

    try {
      btnGuardar.disabled = true;
      btnGuardar.textContent = archivoSeleccionado ? "Subiendo imagen..." : "Guardando...";

      let imagenBase64 = null;
      if (archivoSeleccionado) {
        imagenBase64 = await convertirArchivoABase64(archivoSeleccionado);
      }

      const respuesta = await fetch(id ? `${API_URL}/productos/${id}` : `${API_URL}/productos`, {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, precio, stock, imagen_url, imagenBase64 }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        alert("Aviso: " + (datos.mensaje || "No se pudo guardar el producto."));
        return;
      }

      cancelarEdicion();
      cargarProductos();
    } catch (error) {
      console.error("Error al guardar el producto:", error);
      alert("Error de conexión con el servidor.");
    } finally {
      btnGuardar.disabled = false;
      btnGuardar.textContent = textoOriginalBoton;
    }
  });
}

// 4. Eliminar producto (DELETE /productos/:id)
async function eliminarProducto(id) {
  const confirmar = confirm("¿Deseas eliminar este producto de la base de datos?");
  if (!confirmar) return;

  try {
    await fetch(`${API_URL}/productos/${id}`, { method: "DELETE" });

    if (productoId && productoId.value == id) {
      cancelarEdicion();
    }

    cargarProductos();
  } catch (error) {
    console.error("Error al eliminar producto:", error);
  }
}

// ==========================================
// MENSAJES  (rutas: /mensajes)
// Campos BD: nombre_comple, correo, mensaje, fecha_mensaje
// ==========================================

// 5. Enviar mensaje (POST /mensajes)
if (formContacto) {
  formContacto.addEventListener("submit", async (e) => {
    e.preventDefault();

    const nombre_comple = document.getElementById("nombre").value.trim();
    const correo = document.getElementById("correo").value.trim();
    const mensaje = document.getElementById("mensaje").value.trim();
    const botonSubmit = formContacto.querySelector("button[type='submit']");
    const textoOriginal = botonSubmit ? botonSubmit.textContent : "";

    try {
      if (botonSubmit) {
        botonSubmit.disabled = true;
        botonSubmit.textContent = "Enviando...";
      }

      const respuesta = await fetch(`${API_URL}/mensajes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre_comple, correo, mensaje }),
      });

      const datos = await respuesta.json();

      if (respuesta.ok) {
        alert(datos.mensaje || "¡Mensaje enviado con éxito!");
        formContacto.reset();
        cargarMensajes();
      } else {
        alert("Error al enviar mensaje: " + (datos.mensaje || "Ocurrió un problema"));
      }
    } catch (error) {
      console.error("Error al enviar mensaje:", error);
      alert("No se pudo conectar con el servidor. Verifica que el backend esté encendido.");
    } finally {
      if (botonSubmit) {
        botonSubmit.disabled = false;
        botonSubmit.textContent = textoOriginal;
      }
    }
  });
}

// 6. Consultar mensajes (GET /mensajes)
async function cargarMensajes() {
  if (!listaMensajes) return;

  try {
    const respuesta = await fetch(`${API_URL}/mensajes`);
    const mensajes = await respuesta.json();

    listaMensajes.innerHTML = "";

    if (!Array.isArray(mensajes) || mensajes.length === 0) {
      listaMensajes.innerHTML =
        "<p style='color: #64748b; font-style: italic;'>No hay mensajes registrados aún.</p>";
      return;
    }

    mensajes.forEach((msg) => {
      const fecha = msg.fecha_mensaje
        ? new Date(msg.fecha_mensaje).toLocaleString("es-ES", {
            dateStyle: "short",
            timeStyle: "short",
          })
        : "Reciente";

      const tarjeta = document.createElement("div");
      tarjeta.classList.add("tarjeta-mensaje");

      tarjeta.innerHTML = `
        <div class="mensaje-top">
          <div class="mensaje-autor">
            <strong>${msg.nombre_comple}</strong>
            <span class="mensaje-email">&lt;${msg.correo}&gt;</span>
          </div>
          <span class="mensaje-fecha">${fecha}</span>
        </div>
        <div class="mensaje-cuerpo">${msg.mensaje}</div>
        <button class="btn-eliminar-mensaje" onclick="eliminarMensaje(${msg.id})">Eliminar</button>
      `;

      listaMensajes.appendChild(tarjeta);
    });
  } catch (error) {
    console.error("Error al cargar los mensajes:", error);
    listaMensajes.innerHTML =
      "<p style='color: #dc2626;'>Error al conectar con el servidor para obtener los mensajes.</p>";
  }
}

// 7. Eliminar mensaje (DELETE /mensajes/:id)
async function eliminarMensaje(id) {
  const confirmar = confirm("¿Deseas eliminar este mensaje?");
  if (!confirmar) return;

  try {
    const respuesta = await fetch(`${API_URL}/mensajes/${id}`, { method: "DELETE" });

    if (respuesta.ok) {
      cargarMensajes();
    } else {
      alert("No se pudo eliminar el mensaje.");
    }
  } catch (error) {
    console.error("Error al eliminar mensaje:", error);
  }
}

// Botón para refrescar mensajes manualmente
if (btnRecargarMensajes) {
  btnRecargarMensajes.addEventListener("click", cargarMensajes);
}

// ==========================================
// CARGA INICIAL
// ==========================================
cargarProductos();
cargarMensajes();