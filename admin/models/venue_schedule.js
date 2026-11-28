import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const VenueSchedule = sequelize.define('VenueSchedule', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  venue_id: { type: DataTypes.INTEGER, allowNull: false },
  weekday: { type: DataTypes.SMALLINT, allowNull: false },
  opens_at: DataTypes.TIME,
  closes_at: DataTypes.TIME,
  is_closed: { type: DataTypes.BOOLEAN, defaultValue: false },
}, { tableName: 'venue_schedules', timestamps: false });

export default VenueSchedule;
