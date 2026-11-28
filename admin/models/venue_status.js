import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const VenueStatus = sequelize.define('VenueStatus', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(30), allowNull: false },
}, { tableName: 'venue_statuses', timestamps: false });

export default VenueStatus;
