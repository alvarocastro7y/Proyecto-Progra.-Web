import sequelize from '../../configs/database.js';
import { Venue, VenuePhoto, VenueSchedule, VenueStatus } from '../models/index.js';

export const list = () => Venue.findAll({
  include: [
    { model: VenueStatus, as: 'status' },
    { model: VenuePhoto, as: 'photos' },
    { model: VenueSchedule, as: 'schedules' },
  ],
  order: [['id', 'ASC']],
});

export const find = id => Venue.findByPk(id, {
  include: [
    { model: VenueStatus, as: 'status' },
    { model: VenuePhoto, as: 'photos' },
    { model: VenueSchedule, as: 'schedules' },
  ],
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
export const removePhoto = (id, photoId) => VenuePhoto.destroy({ where: { id: photoId, venue_id: id } });
