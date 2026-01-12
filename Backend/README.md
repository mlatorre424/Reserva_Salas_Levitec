# 📚 Documentación API - Sistema de Reservas

## 📑 Tabla de Contenidos

- [Sedes](#-sedes)
- [Salas](#-salas)
- [Reservas](#-reservas)
- [Usuarios](#-usuarios)
- [Roles](#-roles)

---

## 🏢 Sedes

### POST /sedes

> Crear una nueva sede en la base de datos

**Request Body:**

```json
{
  "nombre": "Sede Central",
  "ubicacion": "Edificio A, Planta 3"
}
```

| Campo       | Tipo   | Descripción                 |
| ----------- | ------ | --------------------------- |
| `nombre`    | String | Nombre de la sede           |
| `ubicacion` | String | Ubicación física de la sede |

**Response:** `200 OK`

```json
{
  "id_sede": 1,
  "nombre": "Sede Central",
  "ubicacion": "Edificio A, Planta 3"
}
```

---

### GET /sedes

> Obtener todas las sedes registradas

**Request:** No requiere parámetros

**Response:** `200 OK`

```json
[
  {
    "id_sede": 1,
    "nombre": "Sede Central",
    "ubicacion": "Edificio A, Planta 3"
  },
  {
    "id_sede": 2,
    "nombre": "Sede Zaragoza",
    "ubicacion": "Parque Tecnológico, Torre Norte"
  }
]
```

---

### GET /sedes/:id

> Obtener una sede específica por ID

**URL Parameters:**

- `id` (Uint) - ID de la sede

**Ejemplo:** `GET /sedes/3`

**Response:** `200 OK`

```json
{
  "id_sede": 3,
  "nombre": "Sede Zaragoza",
  "ubicacion": "Parque Tecnológico, Torre Norte"
}
```

---

### PUT /sedes/:id

> Actualizar los datos de una sede existente

**URL Parameters:**

- `id` (Uint) - ID de la sede

**Request Body:**

```json
{
  "nombre": "Sede Central Actualizada",
  "ubicacion": "Edificio B, Planta 2"
}
```

**Response:** `200 OK`

```json
{
  "id_sede": 1,
  "nombre": "Sede Central Actualizada",
  "ubicacion": "Edificio B, Planta 2"
}
```

---

### DELETE /sedes/:id

> Eliminar una sede por ID

**URL Parameters:**

- `id` (Uint) - ID de la sede

**Ejemplo:** `DELETE /sedes/2`

**Response:** `200 OK`

```json
{
  "message": "Sede eliminada correctamente"
}
```

---

## 🚪 Salas

### POST /salas

> Crear una nueva sala en la base de datos

**Request Body:**

```json
{
  "nombre_sala": "Sala Reuniones 1",
  "capacidad": 10,
  "id_sede": 1,
  "ubicacion": "Planta 2, Pasillo B"
}
```

| Campo         | Tipo   | Descripción                 |
| ------------- | ------ | --------------------------- |
| `nombre_sala` | String | Nombre de la sala           |
| `capacidad`   | Uint   | Número de personas          |
| `id_sede`     | Uint   | ID de la sede asociada      |
| `ubicacion`   | String | Ubicación dentro de la sede |

**Response:** `200 OK`

```json
{
  "id_sala": 3,
  "nombre_sala": "Sala Reuniones 1",
  "capacidad": 10,
  "id_sede": 1,
  "ubicacion": "Planta 2, Pasillo B"
}
```

---

### GET /salas

> Obtener el listado completo de salas

**Request:** No requiere parámetros

**Response:** `200 OK`

```json
[
  {
    "id_sala": 1,
    "nombre_sala": "Sala Principal",
    "capacidad": 20,
    "id_sede": 1,
    "ubicacion": "Planta Baja"
  },
  {
    "id_sala": 2,
    "nombre_sala": "Sala Conferencias",
    "capacidad": 50,
    "id_sede": 1,
    "ubicacion": "Planta 1"
  }
]
```

---

### GET /salas/sede/:id_sede

> Obtener todas las salas de una sede específica

**URL Parameters:**

- `id_sede` (Uint) - ID de la sede

**Descripción:** Devuelve todas las salas cuyo campo `id_sede` coincida con el valor recibido. Si la sede no tiene salas, se devuelve una lista vacía.

**Ejemplo:** `GET /salas/sede/1`

**Response:** `200 OK`

```json
[
  {
    "id_sala": 1,
    "nombre_sala": "Sala Principal",
    "capacidad": 20,
    "id_sede": 1,
    "ubicacion": "Planta Baja"
  },
  {
    "id_sala": 3,
    "nombre_sala": "Sala Reuniones 1",
    "capacidad": 10,
    "id_sede": 1,
    "ubicacion": "Planta 2, Pasillo B"
  }
]
```

---

### GET /salas/:id

> Obtener una sala específica por ID

**URL Parameters:**

- `id` (Uint) - ID de la sala

**Response:** `200 OK`

```json
{
  "id_sala": 2,
  "nombre_sala": "Sala Conferencias",
  "capacidad": 50,
  "id_sede": 1,
  "ubicacion": "Planta 1"
}
```

---

### PUT /salas/:id

> Actualizar los datos de una sala existente

**URL Parameters:**

- `id` (Uint) - ID de la sala

**Request Body:** (todos los campos son opcionales)

```json
{
  "nombre_sala": "Sala Reuniones A",
  "capacidad": 12
}
```

> 💡 **Nota:** La función debe convertir el parámetro id a uint y devolver el objeto actualizado.

**Response:** `200 OK`

```json
{
  "id_sala": 3,
  "nombre_sala": "Sala Reuniones A",
  "capacidad": 12,
  "id_sede": 1,
  "ubicacion": "Planta 2, Pasillo B"
}
```

---

### DELETE /salas/:id

> Eliminar una sala por ID

**URL Parameters:**

- `id` (Uint) - ID de la sala

**Response:** `200 OK`

```json
{
  "message": "Sala eliminada correctamente",
  "id_sala": 3
}
```

---

## 📅 Reservas

### POST /reservas

> Crear una nueva reserva

**Request Body:**

```json
{
  "id_usuario": 2,
  "id_sala": 1,
  "fecha_reserva": "2025-03-10",
  "hora_inicio": "10:00",
  "hora_fin": "12:00",
  "numero_asistentes": 8,
  "motivo": "Reunión semanal",
  "estado": "Pendiente"
}
```

| Campo               | Tipo   | Descripción                | Formato      | Valores permitidos                     |
| ------------------- | ------ | -------------------------- | ------------ | -------------------------------------- |
| `id_usuario`        | Uint   | ID del usuario que reserva | -            | -                                      |
| `id_sala`           | Uint   | ID de la sala a reservar   | -            | -                                      |
| `fecha_reserva`     | String | Fecha de la reserva        | `YYYY-MM-DD` | -                                      |
| `hora_inicio`       | String | Hora de inicio             | `HH:MM`      | -                                      |
| `hora_fin`          | String | Hora de fin                | `HH:MM`      | -                                      |
| `numero_asistentes` | Uint   | Número de asistentes       | -            | -                                      |
| `motivo`            | String | Motivo de la reserva       | -            | -                                      |
| `estado`            | String | Estado de la reserva       | -            | `Pendiente`, `Confirmada`, `Cancelada` |

> ⚠️ **Nota:** El campo `duracion` NO debe enviarse, ya que es calculado automáticamente por MySQL.

**Response:** `200 OK`

```json
{
  "id_reserva": 10,
  "id_usuario": 2,
  "id_sala": 1,
  "fecha_reserva": "2025-03-10",
  "hora_inicio": "10:00",
  "hora_fin": "12:00",
  "duracion": "02:00:00",
  "numero_asistentes": 8,
  "motivo": "Reunión semanal",
  "estado": "Pendiente"
}
```

---

### GET /reservas

> Obtener la lista completa de reservas

**Request:** No requiere parámetros

**Response:** `200 OK`

```json
[
  {
    "id_reserva": 10,
    "id_usuario": 2,
    "id_sala": 1,
    "fecha_reserva": "2025-03-10",
    "hora_inicio": "10:00",
    "hora_fin": "12:00",
    "duracion": "02:00:00",
    "numero_asistentes": 8,
    "motivo": "Reunión semanal",
    "estado": "Pendiente"
  }
]
```

---

### GET /reservas/:id

> Obtener una reserva específica por ID

**URL Parameters:**

- `id` (Uint) - ID de la reserva

**Response:** `200 OK`

```json
{
  "id_reserva": 10,
  "id_usuario": 2,
  "id_sala": 1,
  "fecha_reserva": "2025-03-10",
  "hora_inicio": "10:00",
  "hora_fin": "12:00",
  "duracion": "02:00:00",
  "numero_asistentes": 8,
  "motivo": "Reunión semanal",
  "estado": "Pendiente"
}
```

---

### PUT /reservas/:id

> Actualizar los datos de una reserva existente

**URL Parameters:**

- `id` (Uint) - ID de la reserva

**Request Body:** (todos los campos son opcionales)

```json
{
  "hora_inicio": "09:00",
  "hora_fin": "11:00",
  "estado": "Confirmada"
}
```

> 🔔 **IMPORTANTE:**
>
> - Debes convertir el parámetro id a uint
> - Debes devolver el objeto actualizado con su id_reserva
> - No se envía la duración, MySQL la recalcula

**Response:** `200 OK`

```json
{
  "id_reserva": 10,
  "id_usuario": 2,
  "id_sala": 1,
  "fecha_reserva": "2025-03-10",
  "hora_inicio": "09:00",
  "hora_fin": "11:00",
  "duracion": "02:00:00",
  "numero_asistentes": 8,
  "motivo": "Reunión semanal",
  "estado": "Confirmada"
}
```

---

### DELETE /reservas/:id

> Eliminar una reserva por ID

**URL Parameters:**

- `id` (Uint) - ID de la reserva

**Response:** `200 OK`

```json
{
  "message": "Reserva eliminada correctamente",
  "id_reserva": 10
}
```

---

## 👥 Usuarios

### POST /usuarios

> Crear un nuevo usuario

**Request Body:**

```json
{
  "nombre_apellido": "Laura Gómez",
  "contraseña": "password123",
  "email": "laura.gomez@example.com",
  "departamento": "Marketing"
}
```

| Campo             | Tipo   | Descripción                   |
| ----------------- | ------ | ----------------------------- |
| `nombre_apellido` | String | Nombre completo del usuario   |
| `contraseña`      | String | Contraseña del usuario        |
| `email`           | String | Email del usuario             |
| `departamento`    | String | Departamento al que pertenece |

**Response:** `200 OK`

```json
{
  "id_usuario": 1,
  "nombre_apellido": "Laura Gómez",
  "contraseña": "password123",
  "email": "laura.gomez@example.com",
  "departamento": "Marketing"
}
```

---

### GET /usuarios

> Obtener la lista completa de usuarios

**Request:** No requiere parámetros

**Response:** `200 OK`

```json
[
  {
    "id_usuario": 1,
    "nombre_apellido": "Laura Gómez",
    "contraseña": "password123",
    "email": "laura.gomez@example.com",
    "departamento": "Marketing"
  },
  {
    "id_usuario": 2,
    "nombre_apellido": "Carlos Pérez",
    "contraseña": "abcd1234",
    "email": "carlos.perez@example.com",
    "departamento": "IT"
  }
]
```

---

### GET /usuarios/:id

> Obtener un usuario específico por ID

**URL Parameters:**

- `id` (Uint) - ID del usuario

**Response:** `200 OK`

```json
{
  "id_usuario": 2,
  "nombre_apellido": "Carlos Pérez",
  "contraseña": "abcd1234",
  "email": "carlos.perez@example.com",
  "departamento": "IT"
}
```

---

### PUT /usuarios/:id

> Actualizar los datos de un usuario existente

**URL Parameters:**

- `id` (Uint) - ID del usuario

**Request Body:** (todos los campos son opcionales)

```json
{
  "departamento": "Recursos Humanos",
  "email": "carlos.rh@example.com"
}
```

> ✔ Se convierte el ID de la URL a uint  
> ✔ Se devuelve el objeto completo actualizado con su id_usuario correcto

**Response:** `200 OK`

```json
{
  "id_usuario": 2,
  "nombre_apellido": "Carlos Pérez",
  "contraseña": "abcd1234",
  "email": "carlos.rh@example.com",
  "departamento": "Recursos Humanos"
}
```

---

### DELETE /usuarios/:id

> Eliminar un usuario por ID

**URL Parameters:**

- `id` (Uint) - ID del usuario

**Response:** `200 OK`

```json
{
  "message": "Usuario eliminado correctamente",
  "id_usuario": 2
}
```

---

## 🔐 Roles

### POST /roles

> Crear un nuevo rol

**Request Body:**

```json
{
  "nombre_rol": "Administrador",
  "id_usuario": 3,
  "id_sede": 2
}
```

| Campo        | Tipo   | Descripción             |
| ------------ | ------ | ----------------------- |
| `nombre_rol` | String | Nombre del rol          |
| `id_usuario` | Uint   | ID del usuario asociado |
| `id_sede`    | Uint   | ID de la sede asociada  |

**Response:** `200 OK`

```json
{
  "id_rol": 1,
  "nombre_rol": "Administrador",
  "id_usuario": 3,
  "id_sede": 2
}
```

---

### GET /roles

> Obtener la lista completa de roles

**Request:** No requiere parámetros

**Response:** `200 OK`

```json
[
  {
    "id_rol": 1,
    "nombre_rol": "Administrador",
    "id_usuario": 3,
    "id_sede": 2
  },
  {
    "id_rol": 2,
    "nombre_rol": "Usuario",
    "id_usuario": 5,
    "id_sede": 1
  }
]
```

---

### GET /roles/:id

> Obtener un rol específico por ID

**URL Parameters:**

- `id` (Uint) - ID del rol

**Response:** `200 OK`

```json
{
  "id_rol": 1,
  "nombre_rol": "Administrador",
  "id_usuario": 3,
  "id_sede": 2
}
```

---

### PUT /roles/:id

> Actualizar un rol existente

**URL Parameters:**

- `id` (Uint) - ID del rol

**Request Body:** (todos los campos son opcionales)

```json
{
  "nombre_rol": "Invitado",
  "id_usuario": 3,
  "id_sede": 1
}
```

> ✔ Se convierte el ID de la URL a uint  
> ✔ Se devuelve el rol actualizado, incluyendo el id_rol correcto

**Response:** `200 OK`

```json
{
  "id_rol": 1,
  "nombre_rol": "Invitado",
  "id_usuario": 3,
  "id_sede": 1
}
```

---

### DELETE /roles/:id

> Eliminar un rol por ID

**URL Parameters:**

- `id` (Uint) - ID del rol

**Response:** `200 OK`

```json
{
  "message": "Rol eliminado correctamente",
  "id_rol": 1
}
```

---

## 📝 Notas Importantes

- Todos los IDs son de tipo `Uint` (enteros sin signo)
- Las fechas deben enviarse en formato `YYYY-MM-DD`
- Las horas deben enviarse en formato `HH:MM`
- El campo `duracion` en reservas es calculado automáticamente por MySQL
- Los estados de reservas pueden ser: `Pendiente`, `Confirmada`, `Cancelada`
- El campo `estado` ha sido removido de las salas en esta versión actualizada
