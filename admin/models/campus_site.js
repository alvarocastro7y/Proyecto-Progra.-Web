import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const CampusSite = sequelize.define('CampusSite', {
  id: { type: DataTypes.INTEGER, primaryKey: true },
  name: { type: DataTypes.STRING(100), allowNull: false },
}, { tableName: 'campus_sites', timestamps: false });

export default CampusSite;
