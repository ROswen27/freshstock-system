let carrito = [];
let total = 0;

// cargar productos
fetch("/productos?nocache=" + Date.now())
.then(r => r.json())
.then(data => {
  const cont = document.getElementById("productos");
  cont.innerHTML = "";

  data.forEach(p => {
    cont.innerHTML += `
      <div class="card">
        <img src="/uploads/${p.imagen}" alt="${p.descripcion}">
        <h3>${p.descripcion}</h3>

        <p class="desc">
          ${p.descripcion_larga || "Sin descripción"}
        </p>

        <p class="categoria">
          ${p.categoria || "Sin categoría"}
        </p>

        <p class="precio">S/ ${p.precio}</p>

        <button onclick='add(${JSON.stringify(p)})'>
          Agregar
        </button>
      </div>
    `;
  });
});

// agregar
function add(p){
  let i = carrito.findIndex(x => x.id_producto === p.id_producto);
  if(i !== -1) carrito[i].cantidad++;
  else carrito.push({...p, cantidad:1});
  update();
}

// actualizar carrito
function update(){
  let lista = document.getElementById("lista");
  lista.innerHTML = "";
  total = 0;

  carrito.forEach((p,i)=>{
    total += p.precio * p.cantidad;

    lista.innerHTML += `
      <li>
        ${p.descripcion} x${p.cantidad}
        <div>
          <button onclick="mas(${i})">+</button>
          <button onclick="menos(${i})">-</button>
          <button onclick="del(${i})">❌</button>
        </div>
      </li>
    `;
  });

  document.getElementById("total").innerText = total;
  document.getElementById("count").innerText = carrito.length;
}

// controles
function mas(i){ carrito[i].cantidad++; update(); }
function menos(i){
  carrito[i].cantidad--;
  if(carrito[i].cantidad<=0) carrito.splice(i,1);
  update();
}
function del(i){ carrito.splice(i,1); update(); }

// 🟣 MODAL DE PAGO (LEMON + YAPE)
function comprar(){
  if(carrito.length === 0){
    alert("Carrito vacío");
    return;
  }

  fetch("/crear-cobro", {
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body: JSON.stringify({ total })
  })
  .then(r => r.json())
  .then(data => {

    document.getElementById("modal").innerHTML = `
      <div class="modal-bg">
        <div class="modal-box pago-box">

          <h2 class="titulo-pago">Pagar</h2>

          <p class="total-pago">Total: S/ ${total}</p>

          <div class="qr-container">
            <img src="${data.qr}">
          </div>

          ${
            data.link !== "#"
            ? `<a href="${data.link}" target="_blank" class="btn-pagar">Abrir pago</a>`
            : `<p style="color:gray;">Escanea con Yape</p>`
          }

          <button class="btn-pagar" onclick="pagar()">Ya pagué</button>
          <button class="btn-cancelar" onclick="cerrar()">Cancelar</button>

        </div>
      </div>
    `;
  });
}

// cerrar
function cerrar(){
  document.getElementById("modal").innerHTML = "";
}

// guardar venta
function pagar(){
  fetch("/pagar",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({carrito})
  })
  .then(()=>{

    document.getElementById("modal").innerHTML = `
      <div class="success-full">
        <div class="check">✔</div>
        <p>Pago realizado</p>
      </div>
    `;

    carrito=[];
    update();

    setTimeout(()=>{
      document.getElementById("modal").innerHTML = "";
    },2000);
  });
}