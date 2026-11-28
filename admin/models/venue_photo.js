import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const VenuePhoto = sequelize.define('VenuePhoto', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  venue_id: { type: DataTypes.INTEGER, allowNull: false },
  url: { type: DataTypes.STRING(100), allowNull: false },
}, { tableName: 'venue_photos', timestamps: false });

export default VenuePhoto;
