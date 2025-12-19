const express = require('express');
const Reserva = require('../models/Reserva');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Protege todas las rutas siguientes con autenticación
router.use(authMiddleware);

// Listar todas las reservas del usuario autenticado
router.get('/', async (req, res) => {
  const reservas = await Reserva.find({ usuario: req.userId });
  res.json(reservas);
});

// Crear nueva reserva
router.post('/', async (req, res) => {
  const { fecha, sala, hora } = req.body;

  // Solo se acepta formato 12 horas con AM/PM (ej: 03:30 PM)
  const formato12Horas = /^(0[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/;

  // Se verifica si la hora enviada en la solicitud cumple con el formato permitido.
  if (!formato12Horas.test(hora)) {
    return res.status(400).json({
      msg: 'Formato de hora inválido. Use formato 12 horas con AM/PM (ej. 03:30 PM)'
    });
  }

  // Validar formato estricto YYYY-MM-DD
  const formatoFecha = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;

  if (!formatoFecha.test(fecha)) {
    return res.status(400).json({
      msg: 'Formato de fecha inválido. Use YYYY-MM-DD'
    });
  }

  // Crear la fecha SOLO después de validar el formato
  const fechaReserva = new Date(fecha + 'T00:00:00');

  // Validar que la fecha exista realmente
  if (isNaN(fechaReserva.getTime())) {
    return res.status(400).json({
      msg: 'Fecha inválida'
    });
  }

  // Validar que no sea domingo
  const diaSemana = fechaReserva.getDay();

  if (diaSemana === 0) {
    return res.status(400).json({
      msg: 'No se permiten reservas los domingos'
    });
  }

  // Validación de sala
  if (!sala || !["A", "B", "C"].includes(sala)) {
    return res.status(400).json({ msg: 'Sala inválida' });
  }

  const nueva = new Reserva({
    usuario: req.userId,
    fecha,
    sala,
    hora
  });

  await nueva.save();
  res.status(201).json(nueva);
});

// Eliminar una reserva (solo si pertenece al usuario)
router.delete('/:id', async (req, res) => {
  const resultado = await Reserva.deleteOne({ _id: req.params.id, usuario: req.userId });

  //Si no se elimino ninguna reserva(por que no era suya o no existe)
  if(resultado.deletedCount === 0){
    return res.status(404).json({msg: 'Reserva no encontrada o no autorizada'});
  }

  res.json({ msg: 'Reserva cancelada' });
});

module.exports = router;