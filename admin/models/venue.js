import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const Venue = sequelize.define('Venue', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  business_name: { type: DataTypes.STRING(60), allowNull: false },
  ruc: { type: DataTypes.STRING(11), allowNull: false },
  email: DataTypes.STRING(45),
  phone: DataTypes.STRING(15),
  description: DataTypes.TEXT,
  campus_location: DataTypes.STRING(100),
  logo_url: DataTypes.STRING(100),
  pickup_slot_minutes: DataTypes.INTEGER,
  campus_site_id: { type: DataTypes.INTEGER, allowNull: false },
  venue_status_id: { type: DataTypes.INTEGER, allowNull: false },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
}, { tableName: 'venues', timestamps: true, createdAt: 'created', updatedAt: 'updated' });

export default Venue;
