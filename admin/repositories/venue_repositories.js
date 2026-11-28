import sequelize from '../../configs/database.js';
import { Op } from 'sequelize';
import { Venue, VenuePhoto, VenueSchedule, VenueStatus, CampusSite } from '../models/index.js';
import VenueManagerAssignment from '../models/venue_manager_assignment.js';

const relaciones = [
  { model: VenueStatus, as: 'status' },
  { model: VenuePhoto, as: 'photos' },
  { model: VenueSchedule, as: 'schedules' },
  { model: CampusSite, as: 'campus_site' },
];

// Durante el despliegue la aplicación puede arrancar antes de aplicar la migración.
// En ese caso conserva el acceso al local propio y no concede permisos extra.
const assignmentsFor = async userId => {
  try {
    return await VenueManagerAssignment.findAll({
      where: { user_id: userId }, attributes: ['venue_id'], raw: true,
    });
  } catch (error) {
    if (error.original?.code === '42P01') return [];
    throw error;
  }
};

export const list = () => Venue.findAll({
  include: relaciones,
  order: [['id', 'ASC']],
});

export const find = id => Venue.findByPk(id, {
  include: relaciones,
});

// Solo devuelve locales propios o asignados expresamente al encargado.
export const listManageableByUser = async userId => {
  const assignments = await assignmentsFor(userId);
  return Venue.findAll({
    where: { [Op.or]: [
      { user_id: userId },
      { id: { [Op.in]: assignments.map(item => item.venue_id) } },
    ] },
    include: relaciones,
    order: [['id', 'ASC']],
  });
};

export const canManage = async (userId, venueId) => {
  const venue = await Venue.findOne({ where: { id: venueId, user_id: userId }, attributes: ['id'] });
  if (venue) return true;
  return (await assignmentsFor(userId)).some(item => Number(item.venue_id) === Number(venueId));
};

export const findByUser = userId => Venue.findOne({
  where: { user_id: userId },
  include: relaciones,
  order: [['id', 'ASC']],
});

export const findStatusByName = name => VenueStatus.findOne({
  where: sequelize.where(sequelize.fn('lower', sequelize.col('name')), name),
});

export const update = async (id, values) => {
  const venue = await Venue.findByPk(id);
  if (!venue) return null;
  await venue.update(values);
  return find(id);
};

export const setStatus = async (id, statusId) => update(id, { venue_status_id: statusId });

export const replaceSchedules = async (id, days) => {
  await sequelize.transaction(async transaction => {
    await VenueSchedule.destroy({ where: { venue_id: id }, transaction });
    await VenueSchedule.bulkCreate(days.map(day => ({ ...day, venue_id: id })), { transaction });
  });
  return find(id);
};

export const addPhoto = async (id, url) => VenuePhoto.create({ venue_id: id, url });
export const findPhoto = (id, photoId) => VenuePhoto.findOne({ where: { id: photoId, venue_id: id } });
export const removePhoto = (id, photoId) => VenuePhoto.destroy({ where: { id: photoId, venue_id: id } });
