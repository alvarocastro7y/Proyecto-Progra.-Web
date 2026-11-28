import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const Diner = sequelize.define('Diner', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  names: { type: DataTypes.STRING(45), allowNull: false },
  last_names: { type: DataTypes.STRING(100), allowNull: false },
  phone: DataTypes.STRING(15),
  user_id: { type: DataTypes.INTEGER, allowNull: false },
}, { tableName: 'diners', timestamps: false });

export default Diner;
